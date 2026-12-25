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
  sourceRevisionId?: string | null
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
