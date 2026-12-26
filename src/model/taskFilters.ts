import type { QuickFilter, SortOrder } from './boardTypes'
import { isIsoDate, samePersonName } from './sections'
import type { Task } from './types'

export type TaskFilterCriteria = {
  quickFilter: QuickFilter
  meeting: string
  assignee: string
  search: string
  sortBy: SortOrder
  effectiveDate: string
  authUserId?: string
  contextActor?: string
}

export function filterAndSortTasks(tasks: readonly Task[], criteria: TaskFilterCriteria): Task[] {
  const { quickFilter, meeting, assignee, search, sortBy, effectiveDate, authUserId, contextActor } = criteria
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
      const isMine = authUserId
        ? task.assigneeUserId === authUserId
        : samePersonName(task.assignee, contextActor)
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

  if (sortBy === 'default') return filtered
  return [...filtered].sort((a, b) => {
    const hasA = isIsoDate(a.dueDate)
    const hasB = isIsoDate(b.dueDate)
    if (!hasA && !hasB) return 0
    if (!hasA) return 1
    if (!hasB) return -1
    const da = a.dueDate as string
    const db = b.dueDate as string
    if (da === db) return 0
    return sortBy === 'due_asc' ? da.localeCompare(db) : db.localeCompare(da)
  })
}
