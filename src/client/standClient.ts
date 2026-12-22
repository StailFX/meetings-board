import { resolveSafeApiBaseUrl } from '../brojsRuntime'
import { columns, samePersonName } from '../domain/sections'
import type { BoardServices, Task, TaskChange } from '../domain/types'
import {
  ApiError,
  apiBase,
  isRecord,
  readSessionValue,
  removeSessionValue,
  saveSessionValue,
  tokenKey,
} from './session'

const channelName = 'replica-sync-v1'

function isTask(value: unknown): value is Task {
  if (!isRecord(value)) return false
  return typeof value.id === 'string' && typeof value.title === 'string' && typeof value.meetingId === 'string'
    && Number.isInteger(value.revision) && columns.some(column => column.status === value.status)
    && [value.meetingTitle, value.assignee, value.assigneeUserId, value.proposedBy, value.dueDate, value.quote]
      .every(field => field == null || typeof field === 'string')
    && (value.assignmentState === undefined || ['pending', 'accepted', 'rejected'].some(s => s === value.assignmentState))
    && (value.source == null || (isRecord(value.source) && typeof value.source.meetingId === 'string'
      && typeof value.source.segmentId === 'string'
      && (value.source.sourceRevisionId == null || typeof value.source.sourceRevisionId === 'string')))
}

function broadcastTaskChange(id: string, revision: number) {
  if (typeof BroadcastChannel === 'undefined') return
  const sender = new BroadcastChannel(channelName)
  try { sender.postMessage({ entity: 'task', id, revision }) }
  finally { sender.close() }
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
      method: body ? 'POST' : 'GET',
      headers,
      credentials: 'include',
      cache: 'no-store',
      body: JSON.stringify(body),
      signal,
    })
    const payload: unknown = await response.json().catch(() => null)
    if (!response.ok) {
      throw new ApiError(path, response.status, isRecord(payload) && typeof payload.detail === 'string'
        ? payload.detail : `Ошибка запроса (${response.status}).`)
    }
    return payload
  }

  function ensureSession() {
    session ??= request('/session').then(payload => {
      if (isRecord(payload) && payload.authenticated === false) {
        throw new ApiError('/session', 401, 'Требуется вход.')
      }
      if (!isRecord(payload)) throw new Error('Не удалось открыть сессию.')
      const nextToken = typeof payload.sessionToken === 'string' && payload.sessionToken.trim()
        ? payload.sessionToken.trim()
        : null
      const cookieTeamAuth = (payload.mode === 'team' && payload.authenticated === true) || payload.ok === true
      if (!nextToken && !cookieTeamAuth) throw new Error('Не удалось открыть сессию.')
      if (nextToken) {
        token = nextToken
        saveSessionValue(tokenKey, token)
      }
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
      if (!isRecord(payload) || !Array.isArray(payload.tasks)) throw new Error('Не удалось прочитать список поручений.')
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
      const created = requireTask(await taskRequest('/tasks', { ...command, actor: getActor() }))
      broadcastTaskChange(created.id, created.revision)
      return created
    },
    async updateTask({ taskId, expectedRevision, requestId, patch }) {
      const updated = requireTask(await taskRequest('/tasks/' + encodeURIComponent(taskId), {
        expectedRevision, requestId, actor: getActor(), patch,
      }))
      broadcastTaskChange(updated.id, updated.revision)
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
