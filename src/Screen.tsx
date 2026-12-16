import { Button, Select, TextArea } from '@replica/ui'
import { memo, startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  boardSections,
  columns,
  isIsoDate,
  nextStatus,
  samePersonName,
  statusActions,
  todayIsoDate,
  trackerText,
  uniqueAssignees,
  type BoardServices,
  type Task,
  type TaskChange,
  type TaskPatch,
} from './board'
import { resolveBooleanFeature, resolveSafeApiBaseUrl, resolveSafeHomeHref } from './brojsRuntime'
import { type Assignee, createStandBoard, loadAssignees, readSessionValue, saveSessionValue, standaloneHref } from './standBoard'
import {
  BoardStoreProvider,
  clearStatusMessage,
  resetFilters,
  selectAssigneeFilter,
  selectBusyTaskId,
  selectCopiedTaskId,
  selectMeetingFilter,
  selectStatusMessage,
  selectTrackerCopyEnabled,
  setAssigneeFilter,
  setBusyTaskId,
  setCopiedTaskId,
  setMeetingFilter,
  setStatusMessage,
  setTrackerCopyEnabled,
  useBoardDispatch,
  useBoardSelector,
} from './store'
import { BoardEmotionProvider } from './theme'
import {
  ActorControl,
  ActorLabel,
  ActorLabelText,
  AssigneeRow,
  AvatarChip,
  BackRow,
  BoardHeader,
  BoardIcon,
  BoardLink,
  BoardSection,
  BrandMark,
  BrandMarkBar,
  CardActions,
  CardHead,
  ColumnEmpty,
  ColumnsGrid,
  CountBadge,
  DueDate,
  EmptyPanel,
  Eyebrow,
  FeedbackBanner,
  FilterField,
  FilterLabel,
  FilterMeta,
  FilterToolbar,
  LaneColumn,
  LaneDot,
  MutedSpan,
  MutedText,
  Panel,
  PendingCardsGrid,
  PendingDeck,
  PendingNote,
  QuoteBlock,
  RejectedDeck,
  SectionTitle,
  SkeletonButton,
  SkeletonCard,
  SkeletonChip,
  SkeletonColumn,
  SkeletonDot,
  SkeletonFooter,
  SkeletonGrid,
  SkeletonLaneHead,
  SkeletonLine,
  SkeletonMeta,
  SkeletonPill,
  SourceLink,
  SrOnly,
  StandaloneBrand,
  StandaloneHeader,
  StandaloneShell,
  StatusBadge,
  TaskCardSurface,
  TaskMeta,
  TrackerFallback,
  TrackerFallbackTitle,
  VisibleChip,
  type BadgeTone,
  type Navigation,
} from './ui'

export type BoardFlags = {
  trackerCopy?: unknown
}

export type BoardContext = Navigation & {
  route?: string
  actor?: string
  auth?: {
    role: 'owner' | 'lead' | 'member' | 'viewer'
    user: { id: string }
    permissions?: readonly string[]
  }
  asOfDate?: string
  embedded?: boolean
  signal?: AbortSignal
  services?: BoardServices<TaskChange | undefined>
  apiBaseUrl?: string
  flags?: BoardFlags
  trackerCopyEnabled?: boolean
  initialTasks?: readonly Task[]
}

export type StandaloneBoardProps = {
  apiBaseUrl?: string
  trackerCopyEnabled?: boolean
  homeHref?: string
}

const actors = ['Анна', 'Олег', 'Редактор']
const actorKey = 'replica.shell.actor.v1'
const statusLabels = Object.fromEntries(columns.map(column => [column.status, column.label])) as Record<
  Task['status'],
  string
>

function initialFor(name: string) {
  const trimmed = name.trim()
  return trimmed ? Array.from(trimmed)[0].toUpperCase() : '?'
}

function standaloneRoute() {
  return window.location.hash.slice(1) || '/board'
}

function hrefFor(path: string) {
  return standaloneHref(path, window.location.hostname)
}

export function standaloneHomeHref(host: string) {
  return host === 'ift-1.brojs.ru' ? '/meetings-intake' : '/'
}

export function StandaloneBoard({
  apiBaseUrl,
  trackerCopyEnabled,
  homeHref: configuredHomeHref,
}: StandaloneBoardProps = {}) {
  const [route, setRoute] = useState(standaloneRoute)
  const [actor, setActor] = useState(() => {
    const saved = readSessionValue(actorKey)
    return actors.find(name => samePersonName(name, saved)) ?? actors[0]
  })
  const currentActor = useRef(actor)
  const resolvedApiBaseUrl = resolveSafeApiBaseUrl(apiBaseUrl)
  const resolvedTrackerCopyEnabled =
    trackerCopyEnabled ??
    resolveBooleanFeature(
      'trackerCopy',
      undefined,
      typeof window !== 'undefined' ? window.location?.search : undefined,
      true,
    )
  const resolvedHomeHref = configuredHomeHref
    ? resolveSafeHomeHref(configuredHomeHref)
    : standaloneHomeHref(window.location.hostname)

  const services = useMemo(
    () => createStandBoard(() => currentActor.current, resolvedApiBaseUrl),
    [resolvedApiBaseUrl],
  )

  useEffect(() => {
    const sync = () => setRoute(standaloneRoute())
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  useEffect(() => {
    document.body?.classList.add('rb-standalone-body')
    return () => {
      document.body?.classList.remove('rb-standalone-body')
    }
  }, [])

  function selectActor(name: string) {
    currentActor.current = name
    setActor(name)
    saveSessionValue(actorKey, name)
  }

  return (
    <BoardEmotionProvider>
      <BoardStoreProvider initialTrackerCopyEnabled={resolvedTrackerCopyEnabled}>
        <StandaloneShell className="rb-standalone-shell">
          <StandaloneHeader className="rb-standalone-bar">
            <StandaloneBrand className="rb-standalone-brand" href={resolvedHomeHref}>
              <BrandMark className="rb-standalone-mark" aria-hidden="true">
                <BrandMarkBar className="rb-mark-bar rb-mark-bar-1" $height={8} />
                <BrandMarkBar className="rb-mark-bar rb-mark-bar-2" $height={16} />
                <BrandMarkBar className="rb-mark-bar rb-mark-bar-3" $height={11} />
                <BrandMarkBar className="rb-mark-bar rb-mark-bar-4" $height={18} />
              </BrandMark>
              <span>Реплика</span>
            </StandaloneBrand>
            <ActorLabel className="rb-standalone-actor">
              <ActorLabelText className="rb-standalone-actor-label">Участник</ActorLabelText>
              <ActorControl className="rb-standalone-actor-control">
                <AvatarChip className="rb-avatar rb-avatar-dark" $variant="dark" aria-hidden="true">
                  {initialFor(actor)}
                </AvatarChip>
                <Select
                  aria-label="Участник"
                  size="sm"
                  value={actor}
                  onChange={selectActor}
                  options={actors.map(name => ({ value: name, label: name }))}
                />
              </ActorControl>
            </ActorLabel>
          </StandaloneHeader>
          <Screen
            context={{
              basePath: '/meetings-board',
              route,
              actor,
              services,
              apiBaseUrl: resolvedApiBaseUrl,
              trackerCopyEnabled: resolvedTrackerCopyEnabled,
              hrefFor,
              navigate: path => window.location.assign(hrefFor(path)),
            }}
            trackerCopyEnabled={resolvedTrackerCopyEnabled}
          />
        </StandaloneShell>
      </BoardStoreProvider>
    </BoardEmotionProvider>
  )
}

export default function Screen({
  context,
  trackerCopyEnabled,
}: {
  context: BoardContext
  trackerCopyEnabled?: boolean
}) {
  const resolvedTrackerCopyEnabled =
    trackerCopyEnabled ??
    context.trackerCopyEnabled ??
    resolveBooleanFeature(
      'trackerCopy',
      context.flags?.trackerCopy,
      typeof window !== 'undefined' ? window.location?.search : undefined,
      true,
    )

  return (
    <BoardEmotionProvider>
      <BoardStoreProvider initialTrackerCopyEnabled={resolvedTrackerCopyEnabled}>
        <BoardSection
          className={`replica-board${context.embedded ? ' rb-embedded' : ''}`}
          $embedded={Boolean(context.embedded)}
          aria-label="Доска поручений"
        >
          <BoardHeader className="rb-header">
            <Eyebrow className="rb-eyebrow">Реплика / Исполнение</Eyebrow>
            <h1>Доска поручений</h1>
          </BoardHeader>
          {context.services ? (
            <Board
              context={context}
              services={context.services}
              trackerCopyEnabled={resolvedTrackerCopyEnabled}
            />
          ) : (
            <Panel as="p" className="rb-panel">
              Доска пока не подключена к данным команды.
            </Panel>
          )}
        </BoardSection>
      </BoardStoreProvider>
    </BoardEmotionProvider>
  )
}

function newRequestId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function detailId(route: string | undefined) {
  const match = route?.match(/^\/board\/tasks\/([^/?#]+)\/?$/)
  if (!match) return undefined
  try {
    return decodeURIComponent(match[1])
  } catch {
    return match[1]
  }
}

function BoardSkeleton() {
  return (
    <SkeletonGrid className="rb-skeleton-grid" role="status" aria-live="polite">
      <SrOnly className="rb-sr-only">Загружаем поручения…</SrOnly>
      {[0, 1, 2].map(col => (
        <SkeletonColumn key={col} className="rb-skeleton-col" aria-hidden="true">
          <SkeletonLaneHead className="rb-skeleton-lane-head">
            <SkeletonDot className="rb-skeleton-dot" />
            <SkeletonLine className="rb-skeleton-line rb-skeleton-lane-title" $width="44%" $height={14} />
            <SkeletonPill className="rb-skeleton-pill" />
          </SkeletonLaneHead>
          {[0, 1].map(card => (
            <SkeletonCard key={card} className="rb-skeleton-card">
              <SkeletonLine className="rb-skeleton-line rb-skeleton-title" $width="84%" $height={15} />
              <SkeletonLine className="rb-skeleton-line rb-skeleton-title-short" $width="56%" $height={15} />
              <SkeletonMeta className="rb-skeleton-meta">
                <SkeletonLine className="rb-skeleton-line rb-skeleton-meta-row" $width="72%" $height={11} />
                <SkeletonLine className="rb-skeleton-line rb-skeleton-meta-row-short" $width="48%" $height={11} />
              </SkeletonMeta>
              <SkeletonFooter className="rb-skeleton-footer">
                <SkeletonChip className="rb-skeleton-chip" />
                <SkeletonButton className="rb-skeleton-btn" />
              </SkeletonFooter>
            </SkeletonCard>
          ))}
        </SkeletonColumn>
      ))}
    </SkeletonGrid>
  )
}

function Board({
  context,
  services,
  trackerCopyEnabled,
}: {
  context: BoardContext
  services: BoardServices<TaskChange | undefined>
  trackerCopyEnabled: boolean
}) {
  const dispatch = useBoardDispatch()
  const feedback = useBoardSelector(selectStatusMessage)
  const busyTaskId = useBoardSelector(selectBusyTaskId)
  const storeTrackerCopyEnabled = useBoardSelector(selectTrackerCopyEnabled)
  const taskId = detailId(context.route)
  const { signal } = context
  const [tasks, setTasks] = useState<readonly Task[] | undefined>(context.initialTasks)
  const [readError, setReadError] = useState<{ message: string; unauthorized: boolean } | null>(null)
  const request = useRef(0)
  const active = useRef(false)
  const saving = useRef(false)
  const writing = useRef(false)
  const ownWrite = useRef<TaskChange | null>(null)

  useEffect(() => {
    dispatch(setTrackerCopyEnabled(trackerCopyEnabled))
  }, [dispatch, trackerCopyEnabled])

  const reload = useCallback(async () => {
    if (!active.current || signal?.aborted) return

    const requestId = ++request.current
    try {
      const task = taskId ? await services.getTask(taskId, signal) : undefined
      const result = taskId ? (task ? [task] : []) : await services.listTasks({}, signal)
      if (request.current === requestId) {
        setTasks(result)
        setReadError(null)
      }
    } catch (error) {
      if (request.current === requestId) {
        const status =
          error && typeof error === 'object' && 'status' in error
            ? (error as { status?: unknown }).status
            : undefined
        const unauthorized =
          status === 401 ||
          (error instanceof Error && /сессия истекла|войдите|требуется вход/i.test(error.message))
        setReadError({
          unauthorized,
          message: unauthorized
            ? 'Войдите в команду, чтобы увидеть поручения.'
            : 'Не удалось загрузить поручения.',
        })
      }
    }
  }, [services, signal, taskId])

  useEffect(() => {
    if (signal?.aborted) return

    active.current = true
    let foregroundRead: { seq: number; promise: Promise<void> } | undefined
    const startForeground = () => {
      const promise = reload()
      const current = { seq: request.current, promise }
      foregroundRead = current
      void promise.finally(() => {
        if (foregroundRead === current) foregroundRead = undefined
      })
    }
    startForeground()
    const unsubscribe = services.subscribe?.('task', change => {
      // The write path reconciles in finally after updateTask settles.
      if (writing.current) return
      if (
        change &&
        ownWrite.current &&
        change.id === ownWrite.current.id &&
        change.revision === ownWrite.current.revision
      ) {
        ownWrite.current = null
        return
      }
      void reload()
    })
    const refreshVisible = () => {
      if (document.visibilityState !== 'visible' || saving.current) return
      if (foregroundRead && foregroundRead.seq === request.current) return
      startForeground()
    }
    window.addEventListener('focus', refreshVisible)
    document.addEventListener('visibilitychange', refreshVisible)
    function disconnect() {
      if (!active.current) return

      active.current = false
      request.current++
      ownWrite.current = null
      unsubscribe?.()
      window.removeEventListener('focus', refreshVisible)
      document.removeEventListener('visibilitychange', refreshVisible)
    }
    signal?.addEventListener('abort', disconnect, { once: true })
    return () => {
      signal?.removeEventListener('abort', disconnect)
      disconnect()
    }
  }, [reload, services, signal])

  async function update(task: Task, patch: TaskPatch, message: string) {
    if (!active.current || saving.current) return
    saving.current = true
    writing.current = true
    ownWrite.current = null
    dispatch(setBusyTaskId(task.id))
    dispatch(clearStatusMessage())
    try {
      const result = await services.updateTask({
        taskId: task.id,
        expectedRevision: task.revision,
        requestId: newRequestId(),
        patch,
      })
      if (
        result &&
        typeof result === 'object' &&
        'revision' in result &&
        typeof (result as { revision?: unknown }).revision === 'number'
      ) {
        ownWrite.current = { id: task.id, revision: (result as { revision: number }).revision }
      }
      if (active.current) dispatch(setStatusMessage({ text: message }))
    } catch (error) {
      if (active.current) dispatch(
        setStatusMessage({
          text:
            error instanceof Error
              ? error.message
              : 'Не удалось сохранить поручение. Повторите действие.',
          error: true,
        }),
      )
    } finally {
      writing.current = false
      await reload()
      saving.current = false
      dispatch(setBusyTaskId(null))
    }
  }

  const effectiveTrackerCopy = trackerCopyEnabled && storeTrackerCopyEnabled
  const working = Boolean(busyTaskId)
  const effectiveDate = isIsoDate(context.asOfDate) ? context.asOfDate : todayIsoDate()
  const updateRef = useRef(update)
  updateRef.current = update
  const handleTaskUpdate = useCallback((task: Task, patch: TaskPatch, message: string) => {
    void updateRef.current(task, patch, message)
  }, [])

  const taskCard = useCallback(
    (task: Task) => (
      <TaskCard
        key={task.id}
        task={task}
        context={context}
        effectiveDate={effectiveDate}
        locked={working}
        detail={Boolean(taskId)}
        trackerCopyEnabled={effectiveTrackerCopy}
        onTaskUpdate={handleTaskUpdate}
      />
    ),
    [context, effectiveDate, effectiveTrackerCopy, handleTaskUpdate, taskId, working],
  )

  return (
    <>
      {taskId && (
        <BackRow className="rb-back">
          <BoardLink path="/board" navigation={context}>
            ← Все поручения
          </BoardLink>
        </BackRow>
      )}
      {feedback && (
        <FeedbackBanner
          as="p"
          className="rb-panel rb-feedback"
          $error={Boolean(feedback.error)}
          role={feedback.error ? 'alert' : 'status'}
        >
          {feedback.text}
        </FeedbackBanner>
      )}
      {readError && (
        <FeedbackBanner className="rb-panel rb-feedback" $error={true} role="alert">
          {readError.message}
          {readError.unauthorized && !context.embedded && (
            <Button
              as="a"
              className="rb-button"
              variant="primary"
              href={
                window.location.hostname === 'ift-1.brojs.ru' ||
                window.location.hostname === 'static.brojs.ru'
                  ? '/les#/login'
                  : '/login'
              }
            >
              Войти
            </Button>
          )}
          <Button
            type="button"
            className="rb-button rb-secondary"
            variant="secondary"
            onClick={() => void reload()}
          >
            Повторить
          </Button>
        </FeedbackBanner>
      )}
      {!tasks && !readError && <BoardSkeleton />}
      {tasks &&
        (taskId ? (
          tasks.length > 0 ? (
            taskCard(tasks[0])
          ) : (
            <Panel as="p" className="rb-panel">
              Поручение не найдено.
            </Panel>
          )
        ) : (
          <BoardColumns tasks={tasks} renderCard={taskCard} />
        ))}
    </>
  )
}

function BoardColumns({
  tasks,
  renderCard,
}: {
  tasks: readonly Task[]
  renderCard: (task: Task) => JSX.Element
}) {
  const dispatch = useBoardDispatch()
  const meeting = useBoardSelector(selectMeetingFilter)
  const assignee = useBoardSelector(selectAssigneeFilter)
  const meetings = new Map(tasks.map(task => [task.meetingId, task.meetingTitle ?? task.meetingId]))
  const assignees = uniqueAssignees(tasks)
  const selectedAssignee = assignee
    ? (assignees.find(name => samePersonName(name, assignee)) ?? assignee)
    : ''
  const visible = tasks.filter(
    task => (!meeting || task.meetingId === meeting) && (!assignee || samePersonName(task.assignee, assignee)),
  )
  const sections = boardSections(visible)
  const [fullBoard, setFullBoard] = useState(() => visible.length <= 16)

  useEffect(() => {
    if (fullBoard) return
    startTransition(() => setFullBoard(true))
  }, [fullBoard])

  if (!tasks.length) {
    return (
      <Panel as="p" className="rb-panel">
        Опубликованных поручений пока нет.
      </Panel>
    )
  }

  const pendingCards = fullBoard ? sections.pending : sections.pending.slice(0, 5)
  const rejectedCards = fullBoard ? sections.rejected : sections.rejected.slice(0, 2)

  return (
    <>
      <FilterToolbar className="rb-filters">
        <FilterField className="rb-filter-field">
          <FilterLabel className="rb-filter-label">Встреча</FilterLabel>
          <Select
            aria-label="Встреча"
            value={meeting}
            onChange={value => dispatch(setMeetingFilter(value))}
            options={[
              { value: '', label: 'Все встречи' },
              ...[...meetings].map(([value, label]) => ({ value, label })),
            ]}
          />
        </FilterField>
        <FilterField className="rb-filter-field">
          <FilterLabel className="rb-filter-label">Исполнитель</FilterLabel>
          <Select
            aria-label="Исполнитель"
            value={selectedAssignee}
            onChange={value => dispatch(setAssigneeFilter(value))}
            options={[
              { value: '', label: 'Все исполнители' },
              ...assignees.map(name => ({ value: name, label: name })),
            ]}
          />
        </FilterField>
        <FilterMeta className="rb-filters-meta">
          <Button
            className="rb-button"
            variant="ghost"
            size="sm"
            type="button"
            disabled={!meeting && !assignee}
            aria-label="Сбросить фильтры"
            iconLeft={<BoardIcon name="reset" />}
            onClick={() => dispatch(resetFilters())}
          >
            Сбросить
          </Button>
          <VisibleChip className="rb-visible-chip" aria-live="polite">
            Показано: <strong>{visible.length}</strong>
          </VisibleChip>
        </FilterMeta>
      </FilterToolbar>
      {!visible.length ? (
        <EmptyPanel className="rb-panel rb-empty">
          <p>Поручений с такими фильтрами нет.</p>
        </EmptyPanel>
      ) : (
        <>
          <PendingDeck className="rb-panel rb-pending" aria-label="Ожидают ответа">
            <SectionTitle className="rb-section-title">
              <span className="rb-inbox"><BoardIcon name="inbox" /></span>
              <span>Ожидают ответа</span>
              <CountBadge className="rb-count">{sections.pending.length}</CountBadge>
            </SectionTitle>
            {sections.pending.length ? (
              <PendingCardsGrid className="rb-pending-cards">
                {pendingCards.map(renderCard)}
              </PendingCardsGrid>
            ) : (
              <MutedText className="rb-muted">Сейчас нет запросов на подтверждение.</MutedText>
            )}
          </PendingDeck>
          <ColumnsGrid className="rb-columns">
            {columns.map(({ status, label }) => {
              const laneCards = fullBoard ? sections[status] : sections[status].slice(0, 4)
              return (
                <LaneColumn
                  key={status}
                  className={`rb-column rb-column-${status}`}
                  data-status={status}
                  aria-label={label}
                >
                  <SectionTitle className="rb-section-title">
                    <LaneDot
                      className={`rb-lane-dot rb-lane-dot-${status}`}
                      $tone={status}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                    <CountBadge className="rb-count">{sections[status].length}</CountBadge>
                  </SectionTitle>
                  {sections[status].length ? (
                    laneCards.map(renderCard)
                  ) : (
                    <ColumnEmpty className="rb-muted rb-column-empty">Нет поручений</ColumnEmpty>
                  )}
                </LaneColumn>
              )
            })}
          </ColumnsGrid>
          {sections.rejected.length > 0 && (
            <RejectedDeck className="rb-panel rb-rejected" aria-label="Отклонённые назначения">
              <SectionTitle className="rb-section-title">
                <LaneDot className="rb-lane-dot rb-lane-dot-rejected" $tone="rejected" aria-hidden="true" />
                <span>Отклонённые назначения</span>
                <CountBadge className="rb-count">{sections.rejected.length}</CountBadge>
              </SectionTitle>
              <PendingCardsGrid className="rb-pending-cards">
                {rejectedCards.map(renderCard)}
              </PendingCardsGrid>
            </RejectedDeck>
          )}
        </>
      )}
    </>
  )
}

function AssignmentControl({ context, currentId, locked, onAssign }: {
  context: BoardContext
  currentId?: string | null
  locked: boolean
  onAssign: (id: string) => void
}) {
  const [attempt, setAttempt] = useState(0)
  const [members, setMembers] = useState<Assignee[]>()
  const [failed, setFailed] = useState(false)
  const [selected, setSelected] = useState('')
  const { apiBaseUrl, signal } = context

  useEffect(() => {
    if (!attempt || signal?.aborted) return
    const controller = new AbortController()
    let active = true
    const abort = () => controller.abort()
    signal?.addEventListener('abort', abort)
    const timeout = window.setTimeout(abort, 20000)
    loadAssignees(apiBaseUrl, controller.signal).then(result => {
      if (!controller.signal.aborted) setMembers(result.filter(member => member.id !== currentId))
    }).catch(() => {
      if (!signal?.aborted && active) setFailed(true)
    }).finally(() => window.clearTimeout(timeout))
    return () => {
      active = false
      window.clearTimeout(timeout)
      signal?.removeEventListener('abort', abort)
      abort()
    }
  }, [attempt, apiBaseUrl, currentId, signal])

  function close() {
    setAttempt(0)
    setMembers(undefined)
    setFailed(false)
    setSelected('')
  }

  if (!attempt) return (
    <Button className="rb-button" type="button" variant="secondary" disabled={locked} onClick={() => setAttempt(1)}>
      {currentId ? 'Переназначить' : 'Назначить исполнителя'}
    </Button>
  )

  return (
    <div className="rb-assignment" role="group" aria-label="Назначение исполнителя">
      {failed ? (
        <>
          <span role="alert">Не удалось загрузить участников команды.</span>
          <Button type="button" variant="secondary" onClick={() => { setFailed(false); setAttempt(attempt + 1) }}>
            Повторить
          </Button>
        </>
      ) : !members ? (
        <span role="status">Загружаем участников…</span>
      ) : !members.length ? (
        <span role="status">Нет других доступных исполнителей.</span>
      ) : (
        <>
          <Select
            className="rb-assignment-select"
            aria-label="Новый исполнитель"
            placeholder="Выберите исполнителя"
            value={selected || null}
            disabled={locked}
            onChange={value => {
              if (!locked) setSelected(value)
            }}
            options={members.map(({ id, name }) => ({
              value: id,
              label: members.some(other => samePersonName(other.name, name) && other.id !== id)
                ? `${name} · ${id}`
                : name,
              disabled: locked,
            }))}
          />
          <span>Исполнителю нужно будет принять поручение.</span>
          <Button type="button" variant="primary" disabled={locked || !selected} onClick={() => {
            onAssign(selected)
            close()
          }}>Назначить</Button>
        </>
      )}
      <Button type="button" variant="secondary" onClick={close}>Отмена</Button>
    </div>
  )
}

export const TaskCard = memo(function TaskCard({
  task,
  context,
  effectiveDate: providedEffectiveDate,
  detail,
  locked,
  trackerCopyEnabled = true,
  onUpdate,
  onTaskUpdate,
}: {
  task: Task
  context: BoardContext
  effectiveDate?: string
  detail: boolean
  locked: boolean
  trackerCopyEnabled?: boolean
  onUpdate?: (patch: TaskPatch, message: string) => void
  onTaskUpdate?: (task: Task, patch: TaskPatch, message: string) => void
}) {
  const dispatch = useBoardDispatch()
  const copied = useBoardSelector(state => selectCopiedTaskId(state) === task.id)
  const [manualCopy, setManualCopy] = useState(false)
  const copyTimer = useRef<number>()

  useEffect(() => () => window.clearTimeout(copyTimer.current), [])

  const applyUpdate = (patch: TaskPatch, message: string) => {
    if (onTaskUpdate) onTaskUpdate(task, patch, message)
    else onUpdate?.(patch, message)
  }

  const { auth, actor } = context
  const manager = auth?.role === 'owner' || auth?.role === 'lead'
  const canRespond = auth
    ? (manager || auth.role === 'member') && Boolean(auth.user?.id) && auth.user?.id === task.assigneeUserId
    : samePersonName(actor, task.assignee)
  const canChangeStatus = manager || canRespond
  const pending = task.assignmentState === 'pending'
  const rejected = task.assignmentState === 'rejected'
  const next = nextStatus[task.status]
  const action = statusActions[task.status]
  const statusLabel = pending
    ? 'Ожидает принятия'
    : rejected
      ? 'Назначение отклонено'
      : statusLabels[task.status]
  const effectiveDate = providedEffectiveDate ?? (isIsoDate(context.asOfDate) ? context.asOfDate : todayIsoDate())
  const overdue =
    !pending && !rejected && task.status !== 'done' && isIsoDate(task.dueDate) && task.dueDate < effectiveDate

  async function copyForTracker() {
    if (manualCopy) {
      setManualCopy(false)
      return
    }
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(trackerText(task))
      setManualCopy(false)
      dispatch(setCopiedTaskId(task.id))
      window.clearTimeout(copyTimer.current)
      copyTimer.current = window.setTimeout(() => dispatch(setCopiedTaskId(null)), 2000)
    } catch {
      dispatch(setCopiedTaskId(null))
      setManualCopy(true)
    }
  }

  const badgeTone: BadgeTone = pending ? 'pending' : rejected ? 'rejected' : task.status

  return (
    <TaskCardSurface
      className={`rb-card${detail ? ' rb-card-detail' : ''}${pending ? ' rb-card-pending' : ''}${rejected ? ' rb-card-rejected' : ''}`}
      $detail={detail}
      $pending={pending}
      $rejected={rejected}
    >
      <CardHead className="rb-card-head">
        <h3>
          {detail ? (
            task.title
          ) : (
            <BoardLink path={`/board/tasks/${encodeURIComponent(task.id)}`} navigation={context}>
              {task.title}
            </BoardLink>
          )}
        </h3>
        {(rejected || detail) && (
          <StatusBadge className={`rb-badge rb-badge-${badgeTone}`} $tone={badgeTone}>
            {statusLabel}
          </StatusBadge>
        )}
      </CardHead>
      {detail && task.quote && <QuoteBlock className="rb-quote">«{task.quote}»</QuoteBlock>}
      <TaskMeta className="rb-task-meta">
        <dt>Встреча</dt>
        <dd>{task.meetingTitle ?? task.meetingId}</dd>
        <dt>Исполнитель</dt>
        <dd>
          {task.assignee ? (
            <AssigneeRow className="rb-assignee">
              <AvatarChip className="rb-avatar" aria-hidden="true">
                {initialFor(task.assignee)}
              </AvatarChip>
              <span>{task.assignee}</span>
            </AssigneeRow>
          ) : (
            <MutedSpan className="rb-muted">Не назначен</MutedSpan>
          )}
        </dd>
        {task.proposedBy && (
          <>
            <dt>Предложил</dt>
            <dd>
              <AssigneeRow className="rb-assignee">
                <AvatarChip className="rb-avatar rb-avatar-subtle" $variant="subtle" aria-hidden="true">
                  {initialFor(task.proposedBy)}
                </AvatarChip>
                <span>{task.proposedBy}</span>
              </AssigneeRow>
            </dd>
          </>
        )}
        <dt>Срок</dt>
        <dd>
          <DueDate value={task.dueDate} overdue={overdue} />
        </dd>
      </TaskMeta>
      <CardActions className="rb-actions">
        {canRespond && pending && (
          <>
            <Button
              className="rb-button"
              variant="primary"
              type="button"
              disabled={locked}
              iconLeft={<BoardIcon name="check" />}
              onClick={() => applyUpdate({ assignmentState: 'accepted' }, 'Поручение принято')}
            >
              Принять поручение
            </Button>
            <Button
              className="rb-button rb-secondary"
              variant="secondary"
              type="button"
              disabled={locked}
              iconLeft={<BoardIcon name="decline" />}
              onClick={() => applyUpdate({ assignmentState: 'rejected' }, 'Назначение отклонено')}
            >
              Отклонить
            </Button>
          </>
        )}
        {auth && !task.assigneeUserId && (
          <PendingNote className="rb-muted rb-pending-note">
            Исполнитель не привязан к участнику команды.
            {!manager && ' Обратитесь к владельцу или ведущему.'}
          </PendingNote>
        )}
        {!canRespond && pending && task.assigneeUserId && task.assignee && (
          <PendingNote className="rb-muted rb-pending-note">Подтверждает {task.assignee}</PendingNote>
        )}
        {canChangeStatus && !pending && !rejected && next && (
          <Button
            className="rb-button"
            variant={task.status === 'done' ? 'secondary' : 'primary'}
            iconLeft={<BoardIcon name={task.status === 'done' ? 'reset' : task.status === 'todo' ? 'start' : 'check'} />}
            type="button"
            disabled={locked}
            onClick={() => applyUpdate({ status: next }, action.feedback)}
          >
            {action.label}
          </Button>
        )}
        {manager && (
          <AssignmentControl
            key={task.revision}
            context={context}
            currentId={task.assigneeUserId}
            locked={locked}
            onAssign={assigneeUserId => applyUpdate({ assigneeUserId }, 'Поручение отправлено на принятие')}
          />
        )}
        {task.source && <SourceLink source={task.source} navigation={context} />}
        {detail && trackerCopyEnabled && (
          <Button
            className="rb-button rb-secondary"
            variant="secondary"
            type="button"
            iconLeft={<BoardIcon name={copied ? 'check' : 'copy'} />}
            onClick={() => void copyForTracker()}
          >
            {copied ? 'Скопировано' : 'Скопировать для трекера'}
          </Button>
        )}
      </CardActions>
      {detail && trackerCopyEnabled && manualCopy && (
        <TrackerFallback className="rb-tracker-fallback">
          <TrackerFallbackTitle className="rb-tracker-fallback-title">
            Скопируйте текст для трекера вручную
          </TrackerFallbackTitle>
          <TextArea
            className="rb-tracker-text"
            readOnly
            minRows={5}
            value={trackerText(task)}
            aria-label="Текст для трекера"
            onFocus={event => event.currentTarget.select()}
          />
        </TrackerFallback>
      )}
    </TaskCardSurface>
  )
})
