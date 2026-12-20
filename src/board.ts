export type TaskStatus = 'todo' | 'in_progress' | 'done'
export type AssignmentState = 'pending' | 'accepted' | 'rejected'

export type TaskSource = {
  meetingId: string
  segmentId: string
  sourceRevisionId?: string | null
}

export type TaskActivityItem = {
  at: string
  actor: string
  type: string
  detail?: string
}

export type ExternalRef = {
  provider?: string | null
  key?: string | null
  url?: string | null
}

export type Task = {
  id: string
  meetingId: string
  meetingTitle?: string
  title: string
  assignee?: string | null
  assigneeUserId?: string | null
  proposedBy?: string
  dueDate?: string | null
  quote?: string | null
  notes?: string | null
  rejectionReason?: string | null
  archived?: boolean
  externalRef?: ExternalRef | null
  activity?: TaskActivityItem[]
  status: TaskStatus
  assignmentState?: AssignmentState
  revision: number
  source?: TaskSource | null
}

export type TaskPatch = {
  assignmentState?: 'accepted' | 'rejected'
  rejectionReason?: string | null
  status?: TaskStatus
  assigneeUserId?: string
  title?: string
  dueDate?: string | null
  notes?: string | null
  archived?: boolean
  externalRef?: ExternalRef | null
}

export type TaskCreateCommand = {
  requestId: string
  title: string
  assignee?: string | null
  assigneeUserId?: string | null
  dueDate?: string | null
  notes?: string | null
  meetingId?: string | null
  meetingTitle?: string | null
  segmentId?: string | null
  quote?: string | null
  externalRef?: ExternalRef | null
}

export type TaskCommand = {
  taskId: string
  expectedRevision: number
  requestId: string
  patch: TaskPatch
}

export type TaskChange = { id: string; revision: number }

export type BoardServices<Change = TaskChange> = {
  listTasks(filters: { meetingId?: string; assignee?: string }, signal?: AbortSignal): Promise<readonly Task[]>
  getTask(taskId: string, signal?: AbortSignal): Promise<Task | null | undefined>
  createTask?(command: TaskCreateCommand): Promise<Task>
  updateTask(command: TaskCommand): Promise<unknown>
  subscribe?(entity: 'task', onChange: (change: Change) => void): () => void
}

export const columns = [
  { status: 'todo', label: 'К работе' },
  { status: 'in_progress', label: 'В работе' },
  { status: 'done', label: 'Готово' },
] as const

export const allowedTransitions: Record<TaskStatus, readonly TaskStatus[]> = {
  todo: ['in_progress', 'done'],
  in_progress: ['todo', 'done'],
  done: ['in_progress'],
}

export function statusTargets(task: Task): readonly TaskStatus[] {
  if (task.archived || task.assignmentState === 'pending' || task.assignmentState === 'rejected') return []
  return allowedTransitions[task.status]
}

export function canMoveTaskStatus(from: TaskStatus, to: TaskStatus): boolean {
  return from !== to && allowedTransitions[from].includes(to)
}

export const nextStatus: Record<TaskStatus, TaskStatus> = { todo: 'in_progress', in_progress: 'done', done: 'in_progress' }

export const statusActions: Record<TaskStatus, { label: string; feedback: string }> = {
  todo: { label: 'Начать', feedback: 'Поручение в работе' },
  in_progress: { label: 'Завершить', feedback: 'Поручение завершено' },
  done: { label: 'Вернуть в работу', feedback: 'Поручение возвращено в работу' },
}

export function boardSections(tasks: readonly Task[]) {
  const sections: Record<TaskStatus | 'pending' | 'rejected' | 'archived', Task[]> = {
    pending: [], todo: [], in_progress: [], done: [], rejected: [], archived: [],
  }
  for (const task of tasks) {
    if (task.archived) {
      sections.archived.push(task)
      continue
    }
    const state = task.assignmentState
    sections[state === 'pending' || state === 'rejected' ? state : task.status].push(task)
  }
  return sections
}

export function normalizePersonName(name: string | null | undefined): string {
  return typeof name === 'string' ? name.trim().toLocaleLowerCase('ru') : ''
}

export function samePersonName(a: string | null | undefined, b: string | null | undefined): boolean {
  const left = normalizePersonName(a)
  return Boolean(left) && left === normalizePersonName(b)
}

function hasMixedCase(name: string): boolean {
  return name !== name.toLocaleLowerCase('ru') && name !== name.toLocaleUpperCase('ru')
}

export function uniqueAssignees(tasks: readonly Task[]): string[] {
  const byKey = new Map<string, string>()
  for (const task of tasks) {
    const trimmed = task.assignee?.trim()
    if (!trimmed) continue
    const key = normalizePersonName(trimmed)
    const existing = byKey.get(key)
    if (!existing || (!hasMixedCase(existing) && hasMixedCase(trimmed))) {
      byKey.set(key, trimmed)
    }
  }
  return [...byKey.values()]
}

export function applyTaskUpdate(task: Task, command: TaskCommand, actor: string | undefined): Task {
  if (task.revision !== command.expectedRevision) {
    throw new Error('Поручение уже изменилось. Проверьте его состояние и повторите действие.')
  }
  if (command.patch.assigneeUserId !== undefined || !samePersonName(task.assignee, actor)) {
    throw new Error('Только назначенный исполнитель может изменить поручение.')
  }

  const { patch } = command
  if (patch.assignmentState) {
    if (task.assignmentState !== 'pending') {
      throw new Error('Поручение больше не ожидает ответа.')
    }
    return {
      ...task,
      assignmentState: patch.assignmentState,
      rejectionReason: patch.assignmentState === 'rejected' ? (patch.rejectionReason ?? null) : null,
      revision: task.revision + 1,
    }
  }

  if (patch.status !== undefined) {
    if (!statusTargets(task).includes(patch.status)) {
      throw new Error('Этот переход недоступен для текущего статуса поручения.')
    }
    return { ...task, status: patch.status, revision: task.revision + 1 }
  }

  return {
    ...task,
    ...(patch.title !== undefined ? { title: patch.title } : {}),
    ...(patch.dueDate !== undefined ? { dueDate: patch.dueDate } : {}),
    ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
    ...(patch.archived !== undefined ? { archived: patch.archived } : {}),
    ...(patch.externalRef !== undefined ? { externalRef: patch.externalRef } : {}),
    revision: task.revision + 1,
  }
}

export function sourcePath(source: TaskSource) {
  const base = `/sources/${encodeURIComponent(source.meetingId)}/segments/${encodeURIComponent(source.segmentId)}`
  const revision = source.sourceRevisionId?.trim()
  return revision ? `${base}?revision=${encodeURIComponent(revision)}` : base
}

export function isIsoDate(value?: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function appHref(basePath: string, route: string) {
  return `${basePath.replace(/\/$/, '')}${route}`
}

export function todayIsoDate() {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

export function trackerText(task: Task) {
  const lines = [
    `Задача: ${task.title}`,
    `Исполнитель: ${task.assignee || 'Не назначен'}`,
    `Срок: ${task.dueDate || 'Не указан'}`,
    `Встреча: ${task.meetingTitle ?? task.meetingId}`,
  ]
  if (task.quote) lines.push(`Цитата: «${task.quote}»`)
  if (task.source) lines.push(`Источник: ${sourcePath(task.source)}`)
  return lines.join('\n')
}
