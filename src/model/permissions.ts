import { createRequestId } from '@replica/ui/runtime'
import type { BadgeTone, BoardContext } from './boardTypes'
import { columns, isIsoDate, samePersonName, todayIsoDate } from './sections'
import { statusTargets } from './transitions'
import type { Task, TaskActivityItem, TaskStatus } from './types'

export const statusLabels = Object.fromEntries(
  columns.map(column => [column.status, column.label]),
) as Record<Task['status'], string>

const activityTimeFormat = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatActivityTime(iso: string) {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? iso : activityTimeFormat.format(date)
}

export function describeActivity(item: TaskActivityItem): string {
  switch (item.type) {
    case 'published': return 'Опубликовано из протокола'
    case 'created': return 'Создано вручную'
    case 'accepted': return 'Принято в работу'
    case 'rejected': return item.detail ? `Отклонено: ${item.detail}` : 'Назначение отклонено'
    case 'status': {
      const label = item.detail && item.detail in statusLabels ? statusLabels[item.detail as TaskStatus] : item.detail
      return `Статус → ${label ?? ''}`
    }
    case 'reassigned': return item.detail ? `Переназначено на ${item.detail}` : 'Переназначено'
    case 'edited': return item.detail ? `Изменено: ${item.detail}` : 'Изменены детали'
    case 'archived': return 'Перенесено в архив'
    case 'restored': return 'Восстановлено из архива'
    default: return item.detail || item.type
  }
}

export function taskAccess(task: Task, context: BoardContext) {
  const { auth, actor } = context
  const manager = auth?.role === 'owner' || auth?.role === 'lead'
  const canRespond = auth
    ? (manager || auth.role === 'member') && Boolean(auth.user?.id) && auth.user?.id === task.assigneeUserId
    : samePersonName(actor, task.assignee)
  const canChangeStatus = manager || canRespond
  return { manager, canRespond, canChangeStatus, targets: canChangeStatus ? statusTargets(task) : [] }
}

export function getTaskCardState(
  task: Task,
  context: BoardContext,
  detail: boolean,
  locked: boolean,
  providedEffectiveDate?: string,
) {
  const access = taskAccess(task, context)
  const pending = task.assignmentState === 'pending'
  const rejected = task.assignmentState === 'rejected'
  const archived = Boolean(task.archived)
  const canDrag = !detail && access.targets.length > 0 && !locked
  const statusLabel = archived
    ? 'В архиве'
    : pending ? 'Ожидает принятия' : rejected ? 'Назначение отклонено' : statusLabels[task.status]
  const effectiveDate = providedEffectiveDate ?? (isIsoDate(context.asOfDate) ? context.asOfDate : todayIsoDate())
  const overdue = !archived && !pending && !rejected && task.status !== 'done'
    && isIsoDate(task.dueDate) && task.dueDate < effectiveDate
  const badgeTone: BadgeTone = pending ? 'pending' : rejected ? 'rejected' : task.status
  return { ...access, pending, rejected, archived, canDrag, statusLabel, effectiveDate, overdue, badgeTone }
}

export type TaskCardState = ReturnType<typeof getTaskCardState>

export function statusFeedback(from: TaskStatus, target: TaskStatus): string {
  if (from === 'done') return 'Поручение возвращено в работу'
  if (target === 'in_progress') return 'Поручение в работе'
  if (target === 'done') return 'Поручение завершено'
  return 'Поручение возвращено в «К работе»'
}

export function initialFor(name: string) {
  const trimmed = name.trim()
  return trimmed ? Array.from(trimmed)[0].toUpperCase() : '?'
}

export function newRequestId(): string {
  return createRequestId()
}
