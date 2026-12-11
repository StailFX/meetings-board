export type TaskStatus = 'todo' | 'in_progress' | 'done'
export type AssignmentState = 'pending' | 'accepted' | 'rejected'

export type TaskSource = {
  meetingId: string
  segmentId: string
}

export type Task = {
  id: string
  meetingId: string
  meetingTitle?: string
  title: string
  assignee?: string | null
  proposedBy?: string
  dueDate?: string | null
  quote?: string | null
  status: TaskStatus
  assignmentState?: AssignmentState
  revision: number
  source?: TaskSource | null
}

export type TaskPatch =
  | { assignmentState: 'accepted' | 'rejected'; status?: never }
  | { status: TaskStatus; assignmentState?: never }

export type TaskCommand = {
  taskId: string
  expectedRevision: number
  requestId: string
  patch: TaskPatch
}

export type TaskChange = { id: string; revision: number }

export type BoardServices<Change = TaskChange> = {
  listTasks(filters: { meetingId?: string; assignee?: string }): Promise<readonly Task[]>
  getTask(taskId: string): Promise<Task | null | undefined>
  updateTask(command: TaskCommand): Promise<unknown>
  subscribe?(entity: 'task', onChange: (change: Change) => void): () => void
}

export const columns = [
  { status: 'todo', label: 'К работе' },
  { status: 'in_progress', label: 'В работе' },
  { status: 'done', label: 'Готово' },
] as const

export const nextStatus: Partial<Record<TaskStatus, TaskStatus>> = { todo: 'in_progress', in_progress: 'done' }

export function boardSections(tasks: readonly Task[]) {
  const sections: Record<TaskStatus | 'pending' | 'rejected', Task[]> = {
    pending: [], todo: [], in_progress: [], done: [], rejected: [],
  }
  for (const task of tasks) {
    const state = task.assignmentState
    sections[state === 'pending' || state === 'rejected' ? state : task.status].push(task)
  }
  return sections
}

export function applyTaskUpdate(task: Task, command: TaskCommand, actor: string | undefined): Task {
  if (task.revision !== command.expectedRevision) {
    throw new Error('Поручение уже изменилось. Проверьте его состояние и повторите действие.')
  }
  if (!actor || task.assignee !== actor) {
    throw new Error('Только назначенный исполнитель может изменить поручение.')
  }

  const { patch } = command
  if (patch.assignmentState) {
    if (task.assignmentState !== 'pending') {
      throw new Error('Поручение больше не ожидает ответа.')
    }
    return { ...task, assignmentState: patch.assignmentState, revision: task.revision + 1 }
  }

  if (task.assignmentState === 'pending' || task.assignmentState === 'rejected' || nextStatus[task.status] !== patch.status) {
    throw new Error('Этот переход недоступен для текущего статуса поручения.')
  }
  return { ...task, status: patch.status, revision: task.revision + 1 }
}

export function sourcePath(source: TaskSource) {
  return `/sources/${encodeURIComponent(source.meetingId)}/segments/${encodeURIComponent(source.segmentId)}`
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
