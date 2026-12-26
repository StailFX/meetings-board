import type { BoardServices, Task, TaskChange, TaskPatch } from './types'

export type Navigation = {
  basePath: string
  hrefFor?: (path: string) => string
  navigate?: (path: string) => void
}

export type BoardFlags = {
  trackerCopy?: unknown
}

export type BoardAuth = {
  role: 'owner' | 'lead' | 'member' | 'viewer'
  user: { id: string; name?: string; email?: string }
  team?: { id: string; name?: string }
  permissions?: readonly string[]
}

export type BoardContext = Navigation & {
  route?: string
  actor?: string
  auth?: BoardAuth
  asOfDate?: string
  embedded?: boolean
  sandbox?: boolean
  appConfig?: Record<string, unknown>
  onUnauthorized?: () => void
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

export type QuickFilter = 'all' | 'mine' | 'overdue' | 'pending' | 'archived'
export type SortOrder = 'default' | 'due_asc' | 'due_desc'
export type LaneTone = 'pending' | 'todo' | 'in_progress' | 'done' | 'rejected'
export type BadgeTone = LaneTone | 'overdue'

export type BoardReadError = {
  message: string
  unauthorized: boolean
}

export type TaskUpdateHandler = (
  task: Task,
  patch: TaskPatch,
  message: string,
  expectedRevision?: number,
) => Promise<boolean> | boolean | void
