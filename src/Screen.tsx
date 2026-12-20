import { Button, ButtonBase, ConfirmDialog, DatePicker, Dialog, SearchField, Select, TextArea, TextField } from '@replica/ui'
import { memo, startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  boardSections,
  statusTargets,
  columns,
  isIsoDate,
  samePersonName,
  todayIsoDate,
  trackerText,
  uniqueAssignees,
  type BoardServices,
  type Task,
  type TaskActivityItem,
  type TaskChange,
  type TaskCreateCommand,
  type TaskPatch,
  type TaskStatus,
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
  ActivityList,
  ActivitySection,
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
  CompactTaskSummary,
  ColumnEmpty,
  ColumnsGrid,
  CountBadge,
  DueDate,
  EditFormGrid,
  EmptyPanel,
  ExternalBadge,
  Eyebrow,
  FeedbackBanner,
  FilterField,
  FilterFooterRow,
  FilterLabel,
  FilterMeta,
  FilterToolbar,
  FormRow,
  HeaderRow,
  LaneColumn,
  LaneDot,
  MutedSpan,
  MutedText,
  NotePreview,
  Panel,
  PendingCardsGrid,
  PendingDeck,
  PendingNote,
  QuickFilterBar,
  QuoteBlock,
  ReasonBox,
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

const activityTimeFormat = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

function formatActivityTime(iso: string) {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? iso : activityTimeFormat.format(date)
}

function describeActivity(item: TaskActivityItem): string {
  switch (item.type) {
    case 'published':
      return 'Опубликовано из протокола'
    case 'created':
      return 'Создано вручную'
    case 'accepted':
      return 'Принято в работу'
    case 'rejected':
      return item.detail ? `Отклонено: ${item.detail}` : 'Назначение отклонено'
    case 'status': {
      const label = item.detail && item.detail in statusLabels ? statusLabels[item.detail as TaskStatus] : item.detail
      return `Статус → ${label ?? ''}`
    }
    case 'reassigned':
      return item.detail ? `Переназначено на ${item.detail}` : 'Переназначено'
    case 'edited':
      return item.detail ? `Изменено: ${item.detail}` : 'Изменены детали'
    case 'archived':
      return 'Перенесено в архив'
    case 'restored':
      return 'Восстановлено из архива'
    default:
      return item.detail || item.type
  }
}

function taskAccess(task: Task, context: BoardContext) {
  const { auth, actor } = context
  const manager = auth?.role === 'owner' || auth?.role === 'lead'
  const canRespond = auth
    ? (manager || auth.role === 'member') && Boolean(auth.user?.id) && auth.user?.id === task.assigneeUserId
    : samePersonName(actor, task.assignee)
  const canChangeStatus = manager || canRespond
  return { manager, canRespond, canChangeStatus, targets: canChangeStatus ? statusTargets(task) : [] }
}

function statusFeedback(from: TaskStatus, target: TaskStatus): string {
  if (from === 'done') return 'Поручение возвращено в работу'
  if (target === 'in_progress') return 'Поручение в работе'
  if (target === 'done') return 'Поручение завершено'
  return 'Поручение возвращено в «К работе»'
}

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

  const [createOpen, setCreateOpen] = useState(false)
  const taskId = detailId(context.route)
  const canCreate = Boolean(context.services?.createTask) && context.auth?.role !== 'viewer' && !taskId

  return (
    <BoardEmotionProvider>
      <BoardStoreProvider initialTrackerCopyEnabled={resolvedTrackerCopyEnabled}>
        <BoardSection
          className={`replica-board${context.embedded ? ' rb-embedded' : ''}`}
          $embedded={Boolean(context.embedded)}
          aria-label="Доска поручений"
        >
          <BoardHeader className="rb-header">
            <HeaderRow>
              <div>
                <Eyebrow className="rb-eyebrow">Реплика / Исполнение</Eyebrow>
                <h1>Доска поручений</h1>
              </div>
              {canCreate && (
                <Button type="button" variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
                  + Поручение
                </Button>
              )}
            </HeaderRow>
          </BoardHeader>
          {context.services ? (
            <Board
              context={context}
              services={context.services}
              trackerCopyEnabled={resolvedTrackerCopyEnabled}
              createOpen={createOpen}
              onCloseCreate={() => setCreateOpen(false)}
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
  createOpen = false,
  onCloseCreate,
}: {
  context: BoardContext
  services: BoardServices<TaskChange | undefined>
  trackerCopyEnabled: boolean
  createOpen?: boolean
  onCloseCreate?: () => void
}) {
  const dispatch = useBoardDispatch()
  const feedback = useBoardSelector(selectStatusMessage)
  const busyTaskId = useBoardSelector(selectBusyTaskId)
  const storeTrackerCopyEnabled = useBoardSelector(selectTrackerCopyEnabled)
  const taskId = detailId(context.route)
  const { signal } = context
  const [tasks, setTasks] = useState<readonly Task[] | undefined>(context.initialTasks)
  const [readError, setReadError] = useState<{ message: string; unauthorized: boolean } | null>(null)
  const [creating, setCreating] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newAssigneeId, setNewAssigneeId] = useState('')
  const [newAssigneeName, setNewAssigneeName] = useState('')
  const [newDueDate, setNewDueDate] = useState<string | null>(null)
  const [newNotes, setNewNotes] = useState('')
  const [teamAssignees, setTeamAssignees] = useState<Assignee[] | null>(null)
  const request = useRef(0)
  const active = useRef(false)
  const saving = useRef(false)
  const writing = useRef(false)
  const ownWrite = useRef<TaskChange | null>(null)

  const canCreate = Boolean(services.createTask) && context.auth?.role !== 'viewer' && !taskId

  useEffect(() => {
    if (!createOpen || !context.auth || teamAssignees !== null || signal?.aborted) return
    const controller = new AbortController()
    loadAssignees(context.apiBaseUrl, controller.signal)
      .then(list => { if (!controller.signal.aborted) setTeamAssignees(list) })
      .catch(() => { if (!controller.signal.aborted) setTeamAssignees([]) })
    return () => controller.abort()
  }, [createOpen, context.auth, context.apiBaseUrl, signal, teamAssignees])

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

  async function handleCreateTask(event: React.FormEvent) {
    event.preventDefault()
    if (!services.createTask || creating || !newTitle.trim()) return
    setCreating(true)
    dispatch(clearStatusMessage())
    try {
      const picked = teamAssignees?.find(m => m.id === newAssigneeId)
      const cmd: TaskCreateCommand = {
        requestId: newRequestId(),
        title: newTitle.trim(),
        ...(picked
          ? { assigneeUserId: picked.id, assignee: picked.name }
          : newAssigneeName.trim()
            ? { assignee: newAssigneeName.trim() }
            : {}),
        ...(newDueDate ? { dueDate: newDueDate } : {}),
        ...(newNotes.trim() ? { notes: newNotes.trim() } : {}),
      }
      await services.createTask(cmd)
      onCloseCreate?.()
      setNewTitle('')
      setNewAssigneeId('')
      setNewAssigneeName('')
      setNewDueDate(null)
      setNewNotes('')
      if (active.current) dispatch(setStatusMessage({ text: 'Поручение создано' }))
      await reload()
    } catch (error) {
      if (active.current) {
        dispatch(setStatusMessage({
          text: error instanceof Error ? error.message : 'Не удалось создать поручение.',
          error: true,
        }))
      }
    } finally {
      setCreating(false)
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

  const handleDropTask = useCallback((taskIdDropped: string, targetStatus: TaskStatus) => {
    const task = tasks?.find(t => t.id === taskIdDropped)
    if (!task || working || !taskAccess(task, context).targets.includes(targetStatus)) return
    void updateRef.current(task, { status: targetStatus }, statusFeedback(task.status, targetStatus))
  }, [context, tasks, working])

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
      {createOpen && (
        <Dialog
          open
          onClose={() => { if (!creating) onCloseCreate?.() }}
          title="Новое поручение"
          description="Создайте поручение вручную — оно сразу появится на командной доске."
        >
          <form onSubmit={e => void handleCreateTask(e)} style={{ display: 'grid', gap: 12 }}>
            <TextField
              label="Формулировка"
              required
              maxLength={3000}
              disabled={creating}
              value={newTitle}
              placeholder="Например, подготовить обновлённую смету"
              onValueChange={setNewTitle}
            />
            {context.auth && teamAssignees && teamAssignees.length > 0 ? (
              <Select
                label="Исполнитель"
                disabled={creating}
                value={newAssigneeId}
                onChange={setNewAssigneeId}
                options={[
                  { value: '', label: 'Без исполнителя (взять в работу сразу)' },
                  ...teamAssignees.map(m => ({ value: m.id, label: m.name })),
                ]}
              />
            ) : (
              <TextField
                label="Исполнитель"
                disabled={creating}
                value={newAssigneeName}
                placeholder="Имя исполнителя (необязательно)"
                onValueChange={setNewAssigneeName}
              />
            )}
            <DatePicker
              label="Срок"
              disabled={creating}
              today={effectiveDate}
              value={newDueDate}
              onChange={setNewDueDate}
              clearable
            />
            <TextArea
              label="Заметка (необязательно)"
              disabled={creating}
              minRows={2}
              maxRows={5}
              autosize
              value={newNotes}
              placeholder="Контекст, критерии готовности или ссылка"
              onValueChange={setNewNotes}
            />
            <FormRow style={{ justifyContent: 'flex-end', marginTop: 4 }}>
              <Button type="button" variant="secondary" disabled={creating} onClick={() => onCloseCreate?.()}>
                Отмена
              </Button>
              <Button type="submit" variant="primary" loading={creating} disabled={!newTitle.trim()}>
                Создать поручение
              </Button>
            </FormRow>
          </form>
        </Dialog>
      )}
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
          <BoardColumns
            tasks={tasks}
            context={context}
            effectiveDate={effectiveDate}
            renderCard={taskCard}
            onDropTask={handleDropTask}
          />
        ))}
    </>
  )
}

function BoardColumns({
  tasks,
  context,
  effectiveDate,
  renderCard,
  onDropTask,
}: {
  tasks: readonly Task[]
  context: BoardContext
  effectiveDate: string
  renderCard: (task: Task) => JSX.Element
  onDropTask: (taskId: string, targetStatus: TaskStatus) => void
}) {
  const dispatch = useBoardDispatch()
  const meeting = useBoardSelector(selectMeetingFilter)
  const assignee = useBoardSelector(selectAssigneeFilter)
  const [search, setSearch] = useState('')
  const [quickFilter, setQuickFilter] = useState<'all' | 'mine' | 'overdue' | 'pending' | 'archived'>('all')
  const [sortBy, setSortBy] = useState<'default' | 'due_asc' | 'due_desc'>('default')
  const [dragLane, setDragLane] = useState<TaskStatus | null>(null)

  const meetings = new Map(tasks.map(task => [task.meetingId, task.meetingTitle ?? task.meetingId]))
  const assignees = uniqueAssignees(tasks)
  const selectedAssignee = assignee
    ? (assignees.find(name => samePersonName(name, assignee)) ?? assignee)
    : ''
  const archivedCount = tasks.filter(t => t.archived).length

  const query = search.trim().toLocaleLowerCase('ru')
  const filtered = tasks.filter(task => {
    if (quickFilter === 'archived') {
      if (!task.archived) return false
    } else if (task.archived) {
      return false
    }
    if (meeting && task.meetingId !== meeting) return false
    if (assignee && !samePersonName(task.assignee, assignee)) return false
    if (quickFilter === 'mine') {
      const isMine = context.auth?.user?.id
        ? task.assigneeUserId === context.auth.user.id
        : samePersonName(task.assignee, context.actor)
      if (!isMine) return false
    } else if (quickFilter === 'overdue') {
      const isOverdue =
        task.assignmentState !== 'pending' &&
        task.assignmentState !== 'rejected' &&
        task.status !== 'done' &&
        isIsoDate(task.dueDate) &&
        task.dueDate < effectiveDate
      if (!isOverdue) return false
    } else if (quickFilter === 'pending') {
      if (task.assignmentState !== 'pending') return false
    }
    if (query) {
      const hay = `${task.title} ${task.assignee ?? ''} ${task.meetingTitle ?? ''} ${task.notes ?? ''}`.toLocaleLowerCase('ru')
      if (!hay.includes(query)) return false
    }
    return true
  })

  const visible = useMemo(() => {
    if (sortBy === 'default') return filtered
    return [...filtered].sort((a, b) => {
      const da = isIsoDate(a.dueDate) ? a.dueDate : '9999-99-99'
      const db = isIsoDate(b.dueDate) ? b.dueDate : '9999-99-99'
      if (da === db) return 0
      return sortBy === 'due_asc' ? da.localeCompare(db) : db.localeCompare(da)
    })
  }, [filtered, sortBy])

  const sections = boardSections(visible)
  const [fullBoard, setFullBoard] = useState(() => visible.length <= 16)
  const hasAnyFilter = Boolean(meeting || assignee || search.trim() || quickFilter !== 'all' || sortBy !== 'default')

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
          <FilterLabel className="rb-filter-label">Поиск</FilterLabel>
          <SearchField
            label="Поиск поручений"
            hideLabel
            placeholder="По названию, встрече, заметке…"
            value={search}
            onValueChange={setSearch}
          />
        </FilterField>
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
        <FilterFooterRow>
          <QuickFilterBar role="group" aria-label="Быстрые фильтры">
            {([
              ['all', 'Все'],
              ['mine', 'Мои'],
              ['overdue', 'Просроченные'],
              ['pending', 'Ждут ответа'],
              ...(archivedCount > 0 ? [['archived', `Архив (${archivedCount})`] as const] : []),
            ] as const).map(([key, label]) => (
              <ButtonBase
                key={key}
                type="button"
                aria-pressed={quickFilter === key}
                onClick={() => setQuickFilter(key)}
              >
                {label}
              </ButtonBase>
            ))}
            <ButtonBase
              type="button"
              aria-pressed={sortBy !== 'default'}
              aria-label="Сортировка по сроку"
              onClick={() =>
                setSortBy(cur => (cur === 'default' ? 'due_asc' : cur === 'due_asc' ? 'due_desc' : 'default'))
              }
            >
              {sortBy === 'due_asc' ? 'По сроку ↑' : sortBy === 'due_desc' ? 'По сроку ↓' : 'По сроку'}
            </ButtonBase>
          </QuickFilterBar>
          <FilterMeta className="rb-filters-meta">
            <Button
              className="rb-button"
              variant="ghost"
              size="sm"
              type="button"
              disabled={!hasAnyFilter}
              aria-label="Сбросить фильтры"
              iconLeft={<BoardIcon name="reset" />}
              onClick={() => {
                dispatch(resetFilters())
                setSearch('')
                setQuickFilter('all')
                setSortBy('default')
              }}
            >
              Сбросить
            </Button>
            <VisibleChip className="rb-visible-chip" aria-live="polite">
              Показано: <strong>{visible.length}</strong>
            </VisibleChip>
          </FilterMeta>
        </FilterFooterRow>
      </FilterToolbar>
      {!visible.length ? (
        <EmptyPanel className="rb-panel rb-empty">
          <p>Поручений с такими фильтрами нет.</p>
        </EmptyPanel>
      ) : quickFilter === 'archived' ? (
        <PendingDeck className="rb-panel" aria-label="Архив поручений">
          <SectionTitle className="rb-section-title">
            <span>Архив</span>
            <CountBadge className="rb-count">{sections.archived.length}</CountBadge>
          </SectionTitle>
          <PendingCardsGrid className="rb-pending-cards">
            {sections.archived.map(renderCard)}
          </PendingCardsGrid>
        </PendingDeck>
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
                  $dragOver={dragLane === status}
                  onDragOver={event => {
                    event.preventDefault()
                    event.dataTransfer.dropEffect = 'move'
                    if (dragLane !== status) setDragLane(status)
                  }}
                  onDragLeave={event => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                      setDragLane(current => (current === status ? null : current))
                    }
                  }}
                  onDrop={event => {
                    event.preventDefault()
                    setDragLane(null)
                    const droppedId = event.dataTransfer.getData('text/plain')
                    if (droppedId) onDropTask(droppedId, status)
                  }}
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
  const [rejectOpen, setRejectOpen] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [editing, setEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(task.title)
  const [editDueDate, setEditDueDate] = useState<string | null>(task.dueDate ?? null)
  const [editNotes, setEditNotes] = useState(task.notes ?? '')
  const [editExtKey, setEditExtKey] = useState(task.externalRef?.key ?? '')
  const [editExtUrl, setEditExtUrl] = useState(task.externalRef?.url ?? '')
  const [archiveConfirm, setArchiveConfirm] = useState(false)
  const copyTimer = useRef<number>()

  useEffect(() => () => window.clearTimeout(copyTimer.current), [])

  const applyUpdate = (patch: TaskPatch, message: string) => {
    if (onTaskUpdate) onTaskUpdate(task, patch, message)
    else onUpdate?.(patch, message)
  }

  const { auth } = context
  const { manager, canRespond, canChangeStatus, targets } = taskAccess(task, context)
  const showEdit = detail && editing && canChangeStatus
  const pending = task.assignmentState === 'pending'
  const rejected = task.assignmentState === 'rejected'
  const archived = Boolean(task.archived)
  const canDrag = !detail && targets.length > 0 && !locked
  const statusLabel = archived
    ? 'В архиве'
    : pending
      ? 'Ожидает принятия'
      : rejected
        ? 'Назначение отклонено'
        : statusLabels[task.status]
  const effectiveDate = providedEffectiveDate ?? (isIsoDate(context.asOfDate) ? context.asOfDate : todayIsoDate())
  const overdue =
    !archived && !pending && !rejected && task.status !== 'done' && isIsoDate(task.dueDate) && task.dueDate < effectiveDate

  const safeExtUrl =
    task.externalRef?.url && /^https?:\/\//i.test(task.externalRef.url.trim())
      ? task.externalRef.url.trim()
      : undefined

  function openEdit() {
    setEditTitle(task.title)
    setEditDueDate(task.dueDate ?? null)
    setEditNotes(task.notes ?? '')
    setEditExtKey(task.externalRef?.key ?? '')
    setEditExtUrl(task.externalRef?.url ?? '')
    setEditing(true)
  }

  function saveEdit(event: React.FormEvent) {
    event.preventDefault()
    const trimmedTitle = editTitle.trim()
    if (!trimmedTitle) return
    const extKey = editExtKey.trim()
    const extUrl = editExtUrl.trim()
    const patch: TaskPatch = {
      title: trimmedTitle,
      dueDate: editDueDate || null,
      notes: editNotes.trim() || null,
      externalRef:
        extKey || extUrl
          ? { ...(extKey ? { key: extKey } : {}), ...(extUrl ? { url: extUrl } : {}) }
          : null,
    }
    setEditing(false)
    applyUpdate(patch, 'Изменения сохранены')
  }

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
      draggable={canDrag || undefined}
      onDragStart={
        canDrag
          ? event => {
              event.dataTransfer.setData('text/plain', task.id)
              event.dataTransfer.effectAllowed = 'move'
            }
          : undefined
      }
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
        {(rejected || archived || (detail && !targets.length && !showEdit)) && (
          <StatusBadge className={`rb-badge rb-badge-${badgeTone}`} $tone={badgeTone}>
            {statusLabel}
          </StatusBadge>
        )}
      </CardHead>
      {detail && !showEdit && task.rejectionReason && (
        <ReasonBox role="note">
          <strong>Причина отклонения:</strong> {task.rejectionReason}
        </ReasonBox>
      )}
      {detail && !showEdit && task.notes && <NotePreview>{task.notes}</NotePreview>}
      {detail && task.quote && <QuoteBlock className="rb-quote">«{task.quote}»</QuoteBlock>}
      {showEdit && (
        <EditFormGrid aria-label="Редактирование поручения" onSubmit={saveEdit}>
          <TextField
            label="Формулировка"
            required
            maxLength={3000}
            disabled={locked}
            value={editTitle}
            onValueChange={setEditTitle}
          />
          <DatePicker
            label="Срок"
            disabled={locked}
            today={effectiveDate}
            value={editDueDate}
            onChange={setEditDueDate}
            clearable
          />
          <TextArea
            label="Заметка"
            disabled={locked}
            minRows={2}
            maxRows={6}
            autosize
            value={editNotes}
            placeholder="Краткий контекст, договорённости или уточнения"
            onValueChange={setEditNotes}
          />
          <FormRow className="rb-tracker-fields">
            <TextField
              label="Ключ во внешнем трекере"
              disabled={locked}
              value={editExtKey}
              placeholder="Например, REP-42"
              onValueChange={setEditExtKey}
            />
            <TextField
              label="Ссылка на внешний трекер"
              disabled={locked}
              value={editExtUrl}
              placeholder="https://…"
              onValueChange={setEditExtUrl}
            />
          </FormRow>
          <FormRow>
            <Button type="submit" variant="primary" size="sm" disabled={locked || !editTitle.trim()}>
              Сохранить изменения
            </Button>
            <Button type="button" variant="secondary" size="sm" disabled={locked} onClick={() => setEditing(false)}>
              Отмена
            </Button>
          </FormRow>
        </EditFormGrid>
      )}
      {!detail && (
        <CompactTaskSummary className="rb-summary">
          <div>
            <span>{task.meetingTitle ?? task.meetingId}</span>
            {' · '}
            <span>{task.assignee || 'Не назначен'}</span>
          </div>
          <div className="rb-due"><DueDate value={task.dueDate} overdue={overdue} /></div>
        </CompactTaskSummary>
      )}
      {detail && !showEdit && (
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
          {(task.externalRef?.key || safeExtUrl) && (
            <>
              <dt>Трекер</dt>
              <dd>
                {safeExtUrl ? (
                  <ExternalBadge href={safeExtUrl} target="_blank" rel="noreferrer">
                    {task.externalRef?.key || 'Открыть в трекере'} ↗
                  </ExternalBadge>
                ) : (
                  <span>{task.externalRef?.key}</span>
                )}
              </dd>
            </>
          )}
        </TaskMeta>
      )}
      {!showEdit && (
        <CardActions className="rb-actions">
          {canRespond && pending && !archived && (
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
                onClick={() => {
                  setRejectReason('')
                  setRejectOpen(true)
                }}
              >
                Отклонить
              </Button>
            </>
          )}
          {auth && !task.assigneeUserId && (detail || (!archived && !rejected)) && (
            <PendingNote className="rb-muted rb-pending-note">
              {detail ? 'Исполнитель не привязан к участнику команды.' : 'Исполнитель не привязан к участнику'}
              {detail && !manager && ' Обратитесь к владельцу или ведущему.'}
            </PendingNote>
          )}
          {!canRespond && pending && task.assigneeUserId && task.assignee && (
            <PendingNote className="rb-muted rb-pending-note">Подтверждает {task.assignee}</PendingNote>
          )}
          {targets.length > 0 && (
            <Select
              className="rb-status-select"
              aria-label={`Статус поручения: ${task.title}`}
              size="sm"
              disabled={locked}
              value={task.status}
              options={[task.status, ...targets].map(value => ({ value, label: statusLabels[value] }))}
              onChange={value => {
                const target = targets.find(status => status === value)
                if (!locked && target) applyUpdate({ status: target }, statusFeedback(task.status, target))
              }}
            />
          )}
          {detail && manager && !archived && (
            <AssignmentControl
              key={task.revision}
              context={context}
              currentId={task.assigneeUserId}
              locked={locked}
              onAssign={assigneeUserId => applyUpdate({ assigneeUserId }, 'Поручение отправлено на принятие')}
            />
          )}
          {detail && canChangeStatus && (
            <Button
              className="rb-button rb-secondary"
              variant="secondary"
              type="button"
              disabled={locked}
              onClick={openEdit}
            >
              Редактировать
            </Button>
          )}
          {detail && canChangeStatus && (
            <Button
              className="rb-button rb-secondary"
              variant="secondary"
              type="button"
              disabled={locked}
              onClick={() => {
                if (archived) applyUpdate({ archived: false }, 'Поручение восстановлено из архива')
                else setArchiveConfirm(true)
              }}
            >
              {archived ? 'Восстановить из архива' : 'В архив'}
            </Button>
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
      )}
      {detail && !showEdit && trackerCopyEnabled && manualCopy && (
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
      {detail && task.activity && task.activity.length > 0 && (
        <ActivitySection aria-label="История изменений">
          <h4>История изменений</h4>
          <ActivityList>
            {[...task.activity].reverse().map((item, idx) => (
              <li key={`${item.at}-${idx}`}>
                <span>
                  <strong>{item.actor}</strong> · {describeActivity(item)}
                </span>
                <time dateTime={item.at}>{formatActivityTime(item.at)}</time>
              </li>
            ))}
          </ActivityList>
        </ActivitySection>
      )}
      {rejectOpen && (
        <Dialog
          open
          onClose={() => setRejectOpen(false)}
          title="Отклонить назначение?"
          description="Вы можете кратко указать причину — её увидят ведущий и команда в сводке."
        >
          <form
            style={{ display: 'grid', gap: 12 }}
            onSubmit={event => {
              event.preventDefault()
              const reason = rejectReason.trim()
              setRejectOpen(false)
              applyUpdate(
                { assignmentState: 'rejected', ...(reason ? { rejectionReason: reason } : {}) },
                'Назначение отклонено',
              )
            }}
          >
            <TextArea
              label="Причина (необязательно)"
              minRows={2}
              maxRows={5}
              maxLength={500}
              autosize
              value={rejectReason}
              placeholder="Например, этим занимается другой отдел или задача уже закрыта"
              onValueChange={setRejectReason}
            />
            <FormRow style={{ justifyContent: 'flex-end' }}>
              <Button type="button" variant="secondary" onClick={() => setRejectOpen(false)}>
                Отмена
              </Button>
              <Button type="submit" variant="danger" disabled={locked}>
                Отклонить поручение
              </Button>
            </FormRow>
          </form>
        </Dialog>
      )}
      {archiveConfirm && (
        <ConfirmDialog
          open
          onClose={() => setArchiveConfirm(false)}
          title={`Перенести «${task.title}» в архив?`}
          description="Поручение скроется с активной доски и из счётчиков, но его всегда можно восстановить из вкладки «Архив»."
          confirmLabel="В архив"
          disabled={locked}
          onConfirm={() => {
            setArchiveConfirm(false)
            applyUpdate({ archived: true }, 'Поручение перенесено в архив')
          }}
        />
      )}
    </TaskCardSurface>
  )
})
