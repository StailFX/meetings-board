import {
  appHref as appHrefImpl,
  boardSections as boardSectionsImpl,
  columns as columnsImpl,
  isIsoDate as isIsoDateImpl,
  normalizePersonName as normalizePersonNameImpl,
  samePersonName as samePersonNameImpl,
  sourcePath as sourcePathImpl,
  todayIsoDate as todayIsoDateImpl,
  trackerText as trackerTextImpl,
  uniqueAssignees as uniqueAssigneesImpl,
} from './model/sections'
import {
  allowedTransitions as allowedTransitionsImpl,
  applyTaskUpdate as applyTaskUpdateImpl,
  statusTargets as statusTargetsImpl,
} from './model/transitions'
import type { Task, TaskCommand, TaskSource } from './model/types'

export type {
  AssignmentState,
  BoardServices,
  ExternalRef,
  Task,
  TaskActivityItem,
  TaskChange,
  TaskCommand,
  TaskCreateCommand,
  TaskPatch,
  TaskSource,
  TaskStatus,
} from './model/types'

export const columns = columnsImpl
export const allowedTransitions = allowedTransitionsImpl

export function appHref(basePath: string, route: string) {
  return appHrefImpl(basePath, route)
}

export function boardSections(tasks: readonly Task[]) {
  return boardSectionsImpl(tasks)
}

export function isIsoDate(value?: string | null): value is string {
  return isIsoDateImpl(value)
}

export function normalizePersonName(name: string | null | undefined) {
  return normalizePersonNameImpl(name)
}

export function samePersonName(a: string | null | undefined, b: string | null | undefined) {
  return samePersonNameImpl(a, b)
}

export function sourcePath(source: TaskSource) {
  return sourcePathImpl(source)
}

export function todayIsoDate() {
  return todayIsoDateImpl()
}

export function trackerText(task: Task) {
  return trackerTextImpl(task)
}

export function uniqueAssignees(tasks: readonly Task[]) {
  return uniqueAssigneesImpl(tasks)
}

export function applyTaskUpdate(task: Task, command: TaskCommand, actor: string | undefined) {
  return applyTaskUpdateImpl(task, command, actor)
}

export function statusTargets(task: Task) {
  return statusTargetsImpl(task)
}
