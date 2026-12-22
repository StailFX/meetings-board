import { samePersonName } from '../domain/sections'
import type { TaskCommand } from '../domain/types'

export type UpdateResult = { revision: number }
export type Receipt = TaskCommand & UpdateResult & { actor?: string }

function sameExternalRef(
  left: TaskCommand['patch']['externalRef'],
  right: TaskCommand['patch']['externalRef'],
): boolean {
  if (left === right) return true
  if (!left || !right) return false
  return left.provider === right.provider && left.key === right.key && left.url === right.url
}

export function matchesCommand(receipt: Receipt, command: TaskCommand, actor: string | undefined) {
  const sameActor = (!receipt.actor && !actor) || samePersonName(receipt.actor, actor)
  const left = receipt.patch
  const right = command.patch
  return sameActor &&
    receipt.taskId === command.taskId &&
    receipt.expectedRevision === command.expectedRevision &&
    left.status === right.status &&
    left.assignmentState === right.assignmentState &&
    left.assigneeUserId === right.assigneeUserId &&
    left.title === right.title &&
    left.dueDate === right.dueDate &&
    left.notes === right.notes &&
    left.archived === right.archived &&
    left.rejectionReason === right.rejectionReason &&
    sameExternalRef(left.externalRef, right.externalRef)
}
