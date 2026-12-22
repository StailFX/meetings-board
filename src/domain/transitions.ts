import { samePersonName } from './sections'
import type { Task, TaskCommand, TaskStatus } from './types'

export const allowedTransitions: Record<TaskStatus, readonly TaskStatus[]> = {
  todo: ['in_progress', 'done'],
  in_progress: ['todo', 'done'],
  done: ['in_progress'],
}

export function statusTargets(task: Task): readonly TaskStatus[] {
  if (task.archived || task.assignmentState === 'pending' || task.assignmentState === 'rejected') return []
  return allowedTransitions[task.status]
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
