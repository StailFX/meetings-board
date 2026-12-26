import { columns } from '../model/sections'
import type { Task } from '../model/types'
import { ApiError, isRecord, readSessionValue, removeSessionValue, saveSessionValue, tokenKey } from './session'

export function isTask(value: unknown): value is Task {
  if (!isRecord(value)) return false
  return typeof value.id === 'string' && typeof value.title === 'string' && typeof value.meetingId === 'string'
    && Number.isInteger(value.revision) && columns.some(column => column.status === value.status)
    && [value.meetingTitle, value.assignee, value.assigneeUserId, value.proposedBy, value.dueDate, value.quote, value.sourceRevisionId]
      .every(field => field == null || typeof field === 'string')
    && (value.assignmentState === undefined || ['pending', 'accepted', 'rejected'].some(s => s === value.assignmentState))
    && (value.source == null || (isRecord(value.source) && typeof value.source.meetingId === 'string'
      && typeof value.source.segmentId === 'string'
      && (value.source.sourceRevisionId == null || typeof value.source.sourceRevisionId === 'string')))
}

export function requireTask(value: unknown): Task {
  if (!isTask(value)) throw new Error('Не удалось прочитать поручение.')
  return value
}

export function createTaskRequester(base: string) {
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

  return async function taskRequest(path: string, body?: object, signal?: AbortSignal) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
    const activeSession = ensureSession()
    await activeSession
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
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
}
