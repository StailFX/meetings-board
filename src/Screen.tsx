import { useCallback, useEffect, useRef, useState } from 'react'
import { appHref, boardSections, columns, nextStatus, sourcePath, type BoardServices, type Task, type TaskPatch } from './board'
import { BoardLink, DueDate, SourceLink, type Navigation } from './ui'
import styles from './board.css?inline'

export type BoardContext = Navigation & {
  route?: string
  actor?: string
  asOfDate?: string
  signal?: AbortSignal
  services?: BoardServices
}

function localCalendarDate() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export default function Screen({ context }: { context: BoardContext }) {
  return <section className="replica-board" aria-label="Доска поручений">
    <style>{styles}</style>
    <header className="rb-header"><h1>Доска поручений</h1></header>
    {context.services
      ? <Board context={context} services={context.services} />
      : <p className="rb-panel">Доска пока не подключена к данным команды.</p>}
  </section>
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

function Board({ context, services }: { context: BoardContext; services: BoardServices }) {
  const taskId = detailId(context.route)
  const { signal } = context
  const asOfDate = context.asOfDate ?? localCalendarDate()
  const [tasks, setTasks] = useState<readonly Task[]>()
  const [readError, setReadError] = useState(false)
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean }>()
  const [working, setWorking] = useState(false)
  const request = useRef(0)
  const active = useRef(false)
  const saving = useRef(false)

  const reload = useCallback(async () => {
    if (!active.current || signal?.aborted) return

    const requestId = ++request.current
    try {
      const task = taskId ? await services.getTask(taskId, signal) : undefined
      const result = taskId ? (task ? [task] : []) : await services.listTasks({}, signal)
      if (request.current === requestId) {
        setTasks(result)
        setReadError(false)
      }
    } catch {
      if (request.current === requestId) setReadError(true)
    }
  }, [services, signal, taskId])

  useEffect(() => {
    if (signal?.aborted) return

    active.current = true
    void reload()
    const unsubscribe = services.subscribe?.('task', reload)
    const onVisible = () => {
      if (document.visibilityState === 'visible') void reload()
    }
    window.addEventListener('focus', reload)
    document.addEventListener('visibilitychange', onVisible)
    function disconnect() {
      if (!active.current) return

      active.current = false
      request.current++
      unsubscribe?.()
      window.removeEventListener('focus', reload)
      document.removeEventListener('visibilitychange', onVisible)
    }
    signal?.addEventListener('abort', disconnect, { once: true })
    if (signal?.aborted) disconnect()
    return () => {
      signal?.removeEventListener('abort', disconnect)
      disconnect()
    }
  }, [reload, services, signal])

  async function update(task: Task, patch: TaskPatch, message: string) {
    if (!active.current || saving.current) return
    saving.current = true
    setWorking(true)
    setFeedback(undefined)
    try {
      await services.updateTask({
        taskId: task.id, expectedRevision: task.revision, requestId: crypto.randomUUID(), patch,
      })
      if (active.current) setFeedback({ text: message })
    } catch (error) {
      if (active.current) setFeedback({
        text: error instanceof Error ? error.message : 'Не удалось сохранить поручение. Повторите действие.',
        error: true,
      })
    } finally {
      await reload()
      saving.current = false
      if (active.current) setWorking(false)
    }
  }

  const taskCard = (task: Task) => <TaskCard
    key={task.id}
    task={task}
    context={context}
    asOfDate={asOfDate}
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
    {!tasks && !readError && <p role="status" className="rb-panel">Загружаем поручения…</p>}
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
      <label>Встреча<select value={meeting} onChange={event => setMeeting(event.target.value)}>
        <option value="">Все встречи</option>
        {[...meetings].map(([id, title]) => <option key={id} value={id}>{title}</option>)}
      </select></label>
      <label>Исполнитель<select value={assignee} onChange={event => setAssignee(event.target.value)}>
        <option value="">Все исполнители</option>
        {assignees.map(name => <option key={name}>{name}</option>)}
      </select></label>
    </div>
    {!visible.length ? <div className="rb-panel">
      <p>Поручений с такими фильтрами нет.</p>
      <button className="rb-button rb-secondary" type="button" onClick={reset}>Сбросить фильтры</button>
    </div> : <>
      <section className="rb-panel rb-pending" aria-label="Ожидают ответа">
        <h2>Ожидают ответа <span className="rb-count">{sections.pending.length}</span></h2>
        {sections.pending.length ? <div className="rb-pending-cards">{sections.pending.map(renderCard)}</div>
          : <p className="rb-muted">Сейчас нет запросов на подтверждение.</p>}
      </section>
      <div className="rb-columns">
        {columns.map(({ status, label }) => <section key={status} className="rb-column" aria-label={label}>
          <h2>{label} <span className="rb-count">{sections[status].length}</span></h2>
          {sections[status].length ? sections[status].map(renderCard) : <p className="rb-muted">Нет поручений</p>}
        </section>)}
      </div>
      {sections.rejected.length > 0 && <section className="rb-panel" aria-label="Отклонённые назначения">
        <h2>Отклонённые назначения</h2>
        <div className="rb-pending-cards">{sections.rejected.map(renderCard)}</div>
      </section>}
    </>}
  </>
}

const statusActions = {
  todo: { label: 'Начать', feedback: 'Поручение в работе' },
  in_progress: { label: 'Завершить', feedback: 'Поручение завершено' },
  done: { label: 'Вернуть в работу', feedback: 'Поручение возвращено в работу' },
}

function TaskCard({ task, context, asOfDate, detail, locked, onUpdate }: {
  task: Task
  context: BoardContext
  asOfDate: string
  detail: boolean
  locked: boolean
  onUpdate: (patch: TaskPatch, message: string) => void
}) {
  const isAssignee = Boolean(context.actor) && context.actor === task.assignee
  const pending = task.assignmentState === 'pending'
  const rejected = task.assignmentState === 'rejected'
  const next = nextStatus[task.status]
  const action = statusActions[task.status]
  const statusLabel = pending ? 'Ожидает принятия' : rejected ? 'Назначение отклонено' : columns.find(column => column.status === task.status)?.label ?? task.status
  const overdue = !pending && !rejected && task.status !== 'done' && Boolean(task.dueDate && task.dueDate < asOfDate)

  return <article className="rb-card">
    <h3>{detail ? task.title : <BoardLink path={`/board/tasks/${encodeURIComponent(task.id)}`} navigation={context}>{task.title}</BoardLink>}</h3>
    {(pending || rejected || detail) && <span className={`rb-badge ${pending ? 'rb-badge-pending' : ''}`}>{statusLabel}</span>}
    <dl className="rb-task-meta">
      <dt>Встреча</dt><dd>{task.meetingTitle ?? task.meetingId}</dd>
      <dt>Исполнитель</dt><dd>{task.assignee ?? 'Не назначен'}</dd>
      {task.proposedBy && <><dt>Предложил</dt><dd>{task.proposedBy}</dd></>}
      <dt>Срок</dt><dd><DueDate value={task.dueDate} overdue={overdue} /></dd>
    </dl>
    <div className="rb-actions">
      {task.source && <SourceLink source={task.source} navigation={context} />}
      {isAssignee && pending && <>
        <button className="rb-button" type="button" disabled={locked} onClick={() => onUpdate({ assignmentState: 'accepted' }, 'Поручение принято')}>Беру в работу</button>
        <button className="rb-button rb-secondary" type="button" disabled={locked} onClick={() => onUpdate({ assignmentState: 'rejected' }, 'Назначение отклонено')}>Отклонить</button>
      </>}
      {isAssignee && !pending && !rejected && next && <button className="rb-button rb-secondary" type="button" disabled={locked}
        onClick={() => onUpdate({ status: next }, action.feedback)}>
        {action.label}
      </button>}
      <TrackerCopy task={task} status={statusLabel} basePath={context.basePath} />
    </div>
  </article>
}

function TrackerCopy({ task, status, basePath }: { task: Task; status: string; basePath: string }) {
  const [result, setResult] = useState<'copied' | { text: string }>()

  async function copy() {
    const lines = [task.title, `Встреча: ${task.meetingTitle ?? task.meetingId}`]
    if (task.assignee) lines.push(`Исполнитель: ${task.assignee}`)
    if (task.proposedBy) lines.push(`Предложил: ${task.proposedBy}`)
    if (task.dueDate) lines.push(`Срок: ${task.dueDate}`)
    lines.push(`Статус: ${status}`)
    if (task.source) {
      const url = new URL(appHref(basePath, sourcePath(task.source)), window.location.href)
      lines.push(`Источник: ${url.href}`)
    }
    const text = lines.join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setResult('copied')
    } catch {
      setResult({ text })
    }
  }

  return <>
    <button className="rb-button rb-secondary" type="button" onClick={() => void copy()}>Скопировать для трекера</button>
    {result === 'copied' && <p className="rb-copy-result" role="status">Текст для трекера скопирован.</p>}
    {typeof result === 'object' && <label className="rb-copy-result">
      Текст для трекера
      <textarea readOnly rows={5} value={result.text} onFocus={event => event.currentTarget.select()} />
    </label>}
  </>
}
