import { useCallback, useEffect, useRef, useState } from 'react'
import { boardSections, columns, isIsoDate, nextStatus, todayIsoDate, trackerText, type BoardServices, type Task, type TaskChange, type TaskPatch } from './board'
import { BoardLink, DueDate, SourceLink, type Navigation } from './ui'
import { createStandBoard, readSessionValue, saveSessionValue, standaloneHref } from './standBoard'
import styles from './board.css?inline'

export type BoardContext = Navigation & {
  route?: string
  actor?: string
  asOfDate?: string
  embedded?: boolean
  signal?: AbortSignal
  services?: BoardServices<TaskChange | undefined>
}

const actors = ['Анна', 'Олег', 'Редактор']
const actorKey = 'replica.shell.actor.v1'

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

export function StandaloneBoard() {
  const [route, setRoute] = useState(standaloneRoute)
  const [actor, setActor] = useState(() => {
    const saved = readSessionValue(actorKey)
    return actors.find(name => name === saved) ?? actors[0]
  })
  const currentActor = useRef(actor)
  const [services] = useState(() => createStandBoard(() => currentActor.current))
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

  const homeHref = standaloneHomeHref(window.location.hostname)

  return <main className="rb-standalone-shell">
    <header className="rb-standalone-bar">
      <a className="rb-standalone-brand" href={homeHref}>
        <span className="rb-standalone-mark" aria-hidden="true">
          <span className="rb-mark-bar rb-mark-bar-1" />
          <span className="rb-mark-bar rb-mark-bar-2" />
          <span className="rb-mark-bar rb-mark-bar-3" />
          <span className="rb-mark-bar rb-mark-bar-4" />
        </span>
        <span>Реплика</span>
      </a>
      <label className="rb-standalone-actor">
        <span className="rb-standalone-actor-label">Участник</span>
        <span className="rb-standalone-actor-control">
          <span className="rb-avatar rb-avatar-dark" aria-hidden="true">{initialFor(actor)}</span>
          <select value={actor} onChange={event => selectActor(event.target.value)}>
            {actors.map(name => <option key={name}>{name}</option>)}
          </select>
        </span>
      </label>
    </header>
    <Screen context={{ basePath: '/meetings-board', route, actor, services, hrefFor,
      navigate: path => window.location.assign(hrefFor(path)) }} />
  </main>
}

export default function Screen({ context }: { context: BoardContext }) {
  return <section className={`replica-board${context.embedded ? ' rb-embedded' : ''}`} aria-label="Доска поручений">
    <style>{styles}</style>
    <header className="rb-header">
      <p className="rb-eyebrow">Реплика / Исполнение</p>
      <h1>Доска поручений</h1>
    </header>
    {context.services
      ? <Board context={context} services={context.services} />
      : <p className="rb-panel">Доска пока не подключена к данным команды.</p>}
  </section>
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
  return <div className="rb-skeleton-grid" role="status" aria-live="polite">
    <span className="rb-sr-only">Загружаем поручения…</span>
    {[0, 1, 2].map(col => <div key={col} className="rb-skeleton-col" aria-hidden="true">
      <div className="rb-skeleton-lane-head">
        <span className="rb-skeleton-dot" />
        <span className="rb-skeleton-line rb-skeleton-lane-title" />
        <span className="rb-skeleton-pill" />
      </div>
      {[0, 1].map(card => <div key={card} className="rb-skeleton-card">
        <span className="rb-skeleton-line rb-skeleton-title" />
        <span className="rb-skeleton-line rb-skeleton-title-short" />
        <div className="rb-skeleton-meta">
          <span className="rb-skeleton-line rb-skeleton-meta-row" />
          <span className="rb-skeleton-line rb-skeleton-meta-row-short" />
        </div>
        <div className="rb-skeleton-footer">
          <span className="rb-skeleton-chip" />
          <span className="rb-skeleton-btn" />
        </div>
      </div>)}
    </div>)}
  </div>
}

function Board({ context, services }: { context: BoardContext; services: BoardServices<TaskChange | undefined> }) {
  const taskId = detailId(context.route)
  const [tasks, setTasks] = useState<readonly Task[]>()
  const [readError, setReadError] = useState(false)
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean }>()
  const [working, setWorking] = useState(false)
  const request = useRef(0)
  const saving = useRef(false)

  const reload = useCallback(async () => {
    const requestId = ++request.current
    try {
      const task = taskId ? await services.getTask(taskId) : undefined
      const result = taskId ? (task ? [task] : []) : await services.listTasks({})
      if (request.current === requestId) {
        setTasks(result)
        setReadError(false)
      }
    } catch {
      if (request.current === requestId) setReadError(true)
    }
  }, [services, taskId])

  useEffect(() => {
    void reload()
    const unsubscribe = services.subscribe?.('task', reload)
    const onVisible = () => {
      if (document.visibilityState === 'visible') void reload()
    }
    window.addEventListener('focus', reload)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      request.current++
      unsubscribe?.()
      window.removeEventListener('focus', reload)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [reload, services])

  async function update(task: Task, patch: TaskPatch, message: string) {
    if (saving.current) return
    saving.current = true
    setWorking(true)
    setFeedback(undefined)
    try {
      await services.updateTask({
        taskId: task.id, expectedRevision: task.revision, requestId: newRequestId(), patch,
      })
      setFeedback({ text: message })
    } catch (error) {
      setFeedback({
        text: error instanceof Error ? error.message : 'Не удалось сохранить поручение. Повторите действие.',
        error: true,
      })
    } finally {
      await reload()
      saving.current = false
      setWorking(false)
    }
  }

  const taskCard = (task: Task) => <TaskCard
    key={task.id}
    task={task}
    context={context}
    locked={working}
    detail={Boolean(taskId)}
    onUpdate={(patch, message) => void update(task, patch, message)}
  />

  return <>
    {taskId && <p className="rb-back"><BoardLink path="/board" navigation={context}>← Все поручения</BoardLink></p>}
    {feedback && <p className="rb-panel rb-feedback" role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
    {readError && <div className="rb-panel rb-feedback" role="alert">
      Не удалось загрузить поручения.
      <button type="button" className="rb-button rb-secondary" onClick={() => void reload()}>Повторить</button>
    </div>}
    {!tasks && !readError && <BoardSkeleton />}
    {tasks && (taskId
      ? tasks.length > 0 ? taskCard(tasks[0]) : <p className="rb-panel">Поручение не найдено.</p>
      : <BoardColumns tasks={tasks} renderCard={taskCard} />)}
  </>
}

function BoardColumns({ tasks, renderCard }: { tasks: readonly Task[]; renderCard: (task: Task) => JSX.Element }) {
  const [meeting, setMeeting] = useState('')
  const [assignee, setAssignee] = useState('')
  const meetings = new Map(tasks.map(task => [task.meetingId, task.meetingTitle ?? task.meetingId]))
  const assignees = [...new Set(tasks.flatMap(task => task.assignee ? [task.assignee] : []))]
  const visible = tasks.filter(task => (!meeting || task.meetingId === meeting) && (!assignee || task.assignee === assignee))
  const sections = boardSections(visible)

  if (!tasks.length) return <p className="rb-panel">Опубликованных поручений пока нет.</p>

  function reset() {
    setMeeting('')
    setAssignee('')
  }

  return <>
    <div className="rb-filters">
      <label className="rb-filter-field">
        <span className="rb-filter-label">Встреча</span>
        <select value={meeting} onChange={event => setMeeting(event.target.value)}>
          <option value="">Все встречи</option>
          {[...meetings].map(([id, title]) => <option key={id} value={id}>{title}</option>)}
        </select>
      </label>
      <label className="rb-filter-field">
        <span className="rb-filter-label">Исполнитель</span>
        <select value={assignee} onChange={event => setAssignee(event.target.value)}>
          <option value="">Все исполнители</option>
          {assignees.map(name => <option key={name}>{name}</option>)}
        </select>
      </label>
      <div className="rb-filters-meta">
        <span className="rb-visible-chip" aria-live="polite">Показано: <strong>{visible.length}</strong></span>
      </div>
    </div>
    {!visible.length ? <div className="rb-panel rb-empty">
      <p>Поручений с такими фильтрами нет.</p>
      <button className="rb-button rb-secondary" type="button" onClick={reset}>Сбросить фильтры</button>
    </div> : <>
      <section className="rb-panel rb-pending" aria-label="Ожидают ответа">
        <h2 className="rb-section-title">
          <span className="rb-lane-dot rb-lane-dot-pending" aria-hidden="true" />
          <span>Ожидают ответа</span>
          <span className="rb-count">{sections.pending.length}</span>
        </h2>
        {sections.pending.length ? <div className="rb-pending-cards">{sections.pending.map(renderCard)}</div>
          : <p className="rb-muted">Сейчас нет запросов на подтверждение.</p>}
      </section>
      <div className="rb-columns">
        {columns.map(({ status, label }) => <section key={status} className={`rb-column rb-column-${status}`} data-status={status} aria-label={label}>
          <h2 className="rb-section-title">
            <span className={`rb-lane-dot rb-lane-dot-${status}`} aria-hidden="true" />
            <span>{label}</span>
            <span className="rb-count">{sections[status].length}</span>
          </h2>
          {sections[status].length ? sections[status].map(renderCard) : <p className="rb-muted rb-column-empty">Нет поручений</p>}
        </section>)}
      </div>
      {sections.rejected.length > 0 && <section className="rb-panel rb-rejected" aria-label="Отклонённые назначения">
        <h2 className="rb-section-title">
          <span className="rb-lane-dot rb-lane-dot-rejected" aria-hidden="true" />
          <span>Отклонённые назначения</span>
          <span className="rb-count">{sections.rejected.length}</span>
        </h2>
        <div className="rb-pending-cards">{sections.rejected.map(renderCard)}</div>
      </section>}
    </>}
  </>
}

function TaskCard({ task, context, detail, locked, onUpdate }: {
  task: Task
  context: BoardContext
  detail: boolean
  locked: boolean
  onUpdate: (patch: TaskPatch, message: string) => void
}) {
  const [copied, setCopied] = useState(false)
  const [manualCopy, setManualCopy] = useState(false)
  const copyTimer = useRef<number>()
  useEffect(() => () => window.clearTimeout(copyTimer.current), [])

  const isAssignee = Boolean(context.actor) && context.actor === task.assignee
  const pending = task.assignmentState === 'pending'
  const rejected = task.assignmentState === 'rejected'
  const next = nextStatus[task.status]
  const statusLabel = pending ? 'Ожидает принятия' : rejected ? 'Назначение отклонено' : columns.find(column => column.status === task.status)?.label
  const effectiveDate = isIsoDate(context.asOfDate) ? context.asOfDate : todayIsoDate()
  const overdue = !pending && !rejected && task.status !== 'done' && isIsoDate(task.dueDate) && task.dueDate < effectiveDate

  async function copyForTracker() {
    if (manualCopy) {
      setManualCopy(false)
      return
    }
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(trackerText(task))
      setManualCopy(false)
      setCopied(true)
      window.clearTimeout(copyTimer.current)
      copyTimer.current = window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
      setManualCopy(true)
    }
  }

  const badgeTone = pending ? 'rb-badge-pending' : rejected ? 'rb-badge-rejected' : `rb-badge-${task.status}`

  return <article className={`rb-card${detail ? ' rb-card-detail' : ''}${pending ? ' rb-card-pending' : ''}${rejected ? ' rb-card-rejected' : ''}`}>
    <div className="rb-card-head">
      <h3>{detail ? task.title : <BoardLink path={`/board/tasks/${encodeURIComponent(task.id)}`} navigation={context}>{task.title}</BoardLink>}</h3>
      {(pending || rejected || detail) && <span className={`rb-badge ${badgeTone}`}>{statusLabel}</span>}
    </div>
    {detail && task.quote && <blockquote className="rb-quote">«{task.quote}»</blockquote>}
    <dl className="rb-task-meta">
      <dt>Встреча</dt><dd>{task.meetingTitle ?? task.meetingId}</dd>
      <dt>Исполнитель</dt>
      <dd>
        {task.assignee
          ? <span className="rb-assignee">
            <span className="rb-avatar" aria-hidden="true">{initialFor(task.assignee)}</span>
            <span>{task.assignee}</span>
          </span>
          : <span className="rb-muted">Не назначен</span>}
      </dd>
      {task.proposedBy && <><dt>Предложил</dt><dd>
        <span className="rb-assignee">
          <span className="rb-avatar rb-avatar-subtle" aria-hidden="true">{initialFor(task.proposedBy)}</span>
          <span>{task.proposedBy}</span>
        </span>
      </dd></>}
      <dt>Срок</dt><dd><DueDate value={task.dueDate} overdue={overdue} /></dd>
    </dl>
    <div className="rb-actions">
      {task.source && <SourceLink source={task.source} navigation={context} />}
      {detail && <button className="rb-button rb-secondary" type="button" onClick={() => void copyForTracker()}>
        {copied ? 'Скопировано' : 'Для трекера'}
      </button>}
      {isAssignee && pending && <>
        <button className="rb-button" type="button" disabled={locked} onClick={() => onUpdate({ assignmentState: 'accepted' }, 'Поручение принято')}>Беру в работу</button>
        <button className="rb-button rb-secondary" type="button" disabled={locked} onClick={() => onUpdate({ assignmentState: 'rejected' }, 'Назначение отклонено')}>Отклонить</button>
      </>}
      {!isAssignee && pending && task.assignee && <span className="rb-muted rb-pending-note">Подтверждает {task.assignee}</span>}
      {isAssignee && !pending && !rejected && next && <button className="rb-button rb-secondary" type="button" disabled={locked}
        onClick={() => onUpdate({ status: next }, next === 'done' ? 'Поручение завершено' : 'Поручение в работе')}>
        {next === 'done' ? 'Завершить' : 'Начать'}
      </button>}
    </div>
    {detail && manualCopy && <div className="rb-tracker-fallback">
      <p className="rb-tracker-fallback-title">Скопируйте текст для трекера вручную</p>
      <textarea
        className="rb-tracker-text"
        readOnly
        rows={5}
        value={trackerText(task)}
        aria-label="Текст для трекера"
        onFocus={event => event.currentTarget.select()}
      />
    </div>}
  </article>
}
