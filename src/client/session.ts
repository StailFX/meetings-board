import { isBrojsHost, resolveSafeApiBaseUrl } from '../brojsRuntime'

export const tokenKey = 'replica.session.token.v1'

export type Assignee = { id: string; name: string }

export class ApiError extends Error {
  constructor(readonly path: string, readonly status: number, message: string) {
    super(message)
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function apiBase(host: string) {
  return isBrojsHost(host) ? 'https://replica.readmepls.ru/api' : '/api'
}

export function standaloneHref(path: string, host: string) {
  if (path.startsWith('/sources/')) {
    return host.toLowerCase() === 'ift-1.brojs.ru' ? '/meetings-intake#' + path : path
  }
  return '/meetings-board#' + path
}

export function readSessionValue(key: string) {
  try { return window.sessionStorage.getItem(key) } catch { return null }
}

export function saveSessionValue(key: string, value: string) {
  try { window.sessionStorage.setItem(key, value) } catch { /* The current tab still has the in-memory value. */ }
}

export function removeSessionValue(key: string) {
  try { window.sessionStorage.removeItem?.(key) } catch { /* Ignore storage restrictions. */ }
}

// The shell owns the team session. Never initiate an anonymous handshake here.
export async function loadAssignees(
  apiBaseUrl?: string,
  signal?: AbortSignal,
  onUnauthorized?: () => void,
): Promise<Assignee[]> {
  const token = readSessionValue(tokenKey)
  const response = await fetch(resolveSafeApiBaseUrl(apiBaseUrl) + '/team/members', {
    credentials: 'include',
    cache: 'no-store',
    signal,
    headers: token ? { 'X-Replica-Session': token } : {},
  })
  if (response.status === 401) {
    if (!signal?.aborted) onUnauthorized?.()
    throw new ApiError('/team/members', 401, 'Требуется вход.')
  }
  const payload: unknown = response.ok ? await response.json().catch(() => null) : null
  const invalid = new Error('Не удалось загрузить участников команды.')
  if (!isRecord(payload) || !Array.isArray(payload.members)) throw invalid
  const choices: Assignee[] = []
  for (const member of payload.members) {
    if (
      !isRecord(member) ||
      typeof member.id !== 'string' || !member.id.trim() ||
      typeof member.name !== 'string' || !member.name.trim()
    ) {
      throw invalid
    }
    if (member.role === 'viewer') continue
    if (member.role !== 'member' && member.role !== 'lead' && member.role !== 'owner') throw invalid
    choices.push({ id: member.id, name: member.name })
  }
  return choices
}
