import type { Task, TaskSource, TaskStatus } from './types'

export const columns = [
  { status: 'todo', label: 'К работе' },
  { status: 'in_progress', label: 'В работе' },
  { status: 'done', label: 'Готово' },
] as const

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

export function taskSource(task: Task): TaskSource | undefined {
  const { source } = task
  if (!source) return undefined
  if (source.sourceRevisionId?.trim() || typeof task.sourceRevisionId !== 'string') return source
  return { ...source, sourceRevisionId: task.sourceRevisionId }
}

export function sourcePath(source: TaskSource) {
  const base = `/sources/${encodeURIComponent(source.meetingId)}/segments/${encodeURIComponent(source.segmentId)}`
  const revision = source.sourceRevisionId?.trim()
  return revision ? `${base}?revisionId=${encodeURIComponent(revision)}` : base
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
  const source = taskSource(task)
  if (source) lines.push(`Источник: ${sourcePath(source)}`)
  return lines.join('\n')
}
