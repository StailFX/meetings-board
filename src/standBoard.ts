import { columns, samePersonName, type BoardServices, type Task, type TaskChange } from './board'
import { resolveSafeApiBaseUrl } from './brojsRuntime'

const tokenKey = 'replica.session.token.v1'
const channelName = 'replica-sync-v1'

export function apiBase(host: string) {
  return host === 'ift-1.brojs.ru' || host === 'static.brojs.ru' ? 'https://replica.readmepls.ru/api' : '/api'
}

export function standaloneHref(path: string, host: string) {
  if (path.startsWith('/sources/')) return host === 'ift-1.brojs.ru' ? '/meetings-intake#' + path : path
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

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export type Assignee = { id: string; name: string }

// The shell owns the team session. Never initiate an anonymous handshake here.
export async function loadAssignees(apiBaseUrl?: string, signal?: AbortSignal): Promise<Assignee[]> {
  const token = readSessionValue(tokenKey)
  const response = await fetch(resolveSafeApiBaseUrl(apiBaseUrl) + '/team/members', {
    credentials: 'include', cache: 'no-store', signal,
    headers: token ? { 'X-Replica-Session': token } : {},
  })
  const payload: unknown = response.ok ? await response.json() : null
  const invalid = new Error('Не удалось загрузить участников команды.')
  if (!record(payload) || !Array.isArray(payload.members)) throw invalid
  const choices: Assignee[] = []
  for (const member of payload.members) {
    if (!record(member) || typeof member.id !== 'string' || !member.id.trim()
      || typeof member.name !== 'string' || !member.name.trim()) throw invalid
    if (member.role === 'viewer') continue
    if (member.role !== 'member' && member.role !== 'lead' && member.role !== 'owner') throw invalid
    choices.push({ id: member.id, name: member.name })
  }
  return choices
}

function isTask(value: unknown): value is Task {
  if (!record(value)) return false
  return typeof value.id === 'string' && typeof value.title === 'string' && typeof value.meetingId === 'string'
    && Number.isInteger(value.revision) && columns.some(column => column.status === value.status)
    && [value.meetingTitle, value.assignee, value.assigneeUserId, value.proposedBy, value.dueDate, value.quote]
      .every(field => field == null || typeof field === 'string')
    && (value.assignmentState === undefined || ['pending', 'accepted', 'rejected'].some(s => s === value.assignmentState))
    && (value.source == null || (record(value.source) && typeof value.source.meetingId === 'string'
      && typeof value.source.segmentId === 'string'
      && (value.source.sourceRevisionId == null || typeof value.source.sourceRevisionId === 'string')))
}

class ApiError extends Error {
  constructor(readonly path: string, readonly status: number, message: string) { super(message) }
}

export function createStandBoard(getActor: () => string, apiBaseUrl?: string): BoardServices<TaskChange | undefined> {
  const base = apiBaseUrl ? resolveSafeApiBaseUrl(apiBaseUrl) : apiBase(window.location.hostname)
  let token = readSessionValue(tokenKey)
  let session: Promise<void> | undefined

  async function request(path: string, body?: object, signal?: AbortSignal): Promise<unknown> {
    const headers = new Headers()
    if (token) headers.set('X-Replica-Session', token)
    if (body) headers.set('Content-Type', 'application/json')
    const response = await fetch(base + path, {
      method: body ? 'POST' : 'GET', headers, credentials: 'include', cache: 'no-store', body: JSON.stringify(body), signal,
    })
    const payload: unknown = await response.json().catch(() => null)
    if (!response.ok) {
      throw new ApiError(path, response.status, record(payload) && typeof payload.detail === 'string'
        ? payload.detail : `Ошибка запроса (${response.status}).`)
    }
    return payload
  }

  function ensureSession() {
    session ??= request('/session').then(payload => {
      if (record(payload) && payload.authenticated === false) {
        throw new ApiError('/session', 401, 'Требуется вход.')
      }
      if (!record(payload) || typeof payload.sessionToken !== 'string' || !payload.sessionToken) {
        throw new Error('Не удалось открыть сессию.')
      }
      token = payload.sessionToken
      saveSessionValue(tokenKey, token)
    }).catch(error => {
      session = undefined
      throw error
    })
    return session
  }

  async function taskRequest(path: string, body?: object, signal?: AbortSignal) {
    const activeSession = ensureSession()
    await activeSession
    try {
      return await request(path, body, signal)
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error
      if (session === activeSession) {
        session = undefined
        token = null
        removeSessionValue(tokenKey)
      }
      await ensureSession()
      return request(path, body, signal)
    }
  }

  function requireTask(value: unknown) {
    if (!isTask(value)) throw new Error('Не удалось прочитать поручение.')
    return value
  }

  return {
    async listTasks({ meetingId, assignee }, signal) {
      const payload = await taskRequest('/tasks', undefined, signal)
      if (!record(payload) || !Array.isArray(payload.tasks)) throw new Error('Не удалось прочитать список поручений.')
      return payload.tasks.map(requireTask).filter(task =>
        (!meetingId || task.meetingId === meetingId) && (!assignee || samePersonName(task.assignee, assignee)))
    },
    async getTask(id, signal) {
      const path = '/tasks/' + encodeURIComponent(id)
      try { return requireTask(await taskRequest(path, undefined, signal)) }
      catch (error) {
        if (error instanceof ApiError && error.path === path && error.status === 404) return null
        throw error
      }
    },
    async createTask(command) {
      const created = requireTask(await taskRequest('/tasks', {
        ...command, actor: getActor(),
      }))
      if (typeof BroadcastChannel !== 'undefined') {
        const sender = new BroadcastChannel(channelName)
        try { sender.postMessage({ entity: 'task', id: created.id, revision: created.revision }) }
        finally { sender.close() }
      }
      return created
    },
    async updateTask({ taskId, expectedRevision, requestId, patch }) {
      const updated = requireTask(await taskRequest('/tasks/' + encodeURIComponent(taskId), {
        expectedRevision, requestId, actor: getActor(), patch,
      }))
      if (typeof BroadcastChannel !== 'undefined') {
        const sender = new BroadcastChannel(channelName)
        try { sender.postMessage({ entity: 'task', id: updated.id, revision: updated.revision }) }
        finally { sender.close() }
      }
      return updated
    },
    subscribe(entity, onChange) {
      if (typeof BroadcastChannel === 'undefined') return () => {}
      const receiver = new BroadcastChannel(channelName)
      receiver.onmessage = ({ data }: MessageEvent<{ entity?: string } & Partial<TaskChange>>) => {
        if (data?.entity === entity) {
          const { id, revision } = data
          onChange(typeof id === 'string' && typeof revision === 'number' ? { id, revision } : undefined)
        }
      }
      return () => receiver.close()
    },
  }
}
