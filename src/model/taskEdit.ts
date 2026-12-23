import { newRequestId } from './permissions'
import type { Task, TaskCreateCommand, TaskPatch } from './types'

export type TaskEditFields = {
  title: string
  dueDate: string | null
  notes: string
  extKey: string
  extUrl: string
}

export function buildEditPatch(task: Task, fields: TaskEditFields): TaskPatch {
  const nextDueDate = fields.dueDate || null
  const nextNotes = fields.notes.trim() || null
  const nextExternalRef = fields.extKey || fields.extUrl
    ? { ...(fields.extKey ? { key: fields.extKey } : {}), ...(fields.extUrl ? { url: fields.extUrl } : {}) }
    : null
  const currentExternalRef = task.externalRef?.key || task.externalRef?.url
    ? {
        ...(task.externalRef.key ? { key: task.externalRef.key } : {}),
        ...(task.externalRef.url ? { url: task.externalRef.url } : {}),
      }
    : null
  const sameExternalRef =
    (nextExternalRef === null && currentExternalRef === null) ||
    (nextExternalRef !== null &&
      currentExternalRef !== null &&
      nextExternalRef.key === currentExternalRef.key &&
      nextExternalRef.url === currentExternalRef.url)

  const patch: TaskPatch = {}
  if (fields.title !== task.title) patch.title = fields.title
  if (nextDueDate !== (task.dueDate ?? null)) patch.dueDate = nextDueDate
  if (nextNotes !== (task.notes ?? null)) patch.notes = nextNotes
  if (!sameExternalRef) patch.externalRef = nextExternalRef
  return patch
}

export function buildCreateTaskCommand(fields: {
  title: string
  pickedAssignee?: { id: string; name: string }
  assigneeName: string
  dueDate: string | null
  notes: string
}): TaskCreateCommand {
  const trimmedAssignee = fields.assigneeName.trim()
  const trimmedNotes = fields.notes.trim()
  return {
    requestId: newRequestId(),
    title: fields.title.trim(),
    ...(fields.pickedAssignee
      ? { assigneeUserId: fields.pickedAssignee.id, assignee: fields.pickedAssignee.name }
      : trimmedAssignee ? { assignee: trimmedAssignee } : {}),
    ...(fields.dueDate ? { dueDate: fields.dueDate } : {}),
    ...(trimmedNotes ? { notes: trimmedNotes } : {}),
  }
}
