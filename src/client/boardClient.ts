import { SYNC_CHANNEL_NAME, createSyncScope, isMatchingSyncScope } from '@replica/ui/runtime'
import { resolveSafeApiBaseUrl } from '../brojsRuntime'
import { samePersonName } from '../model/sections'
import type { BoardServices, TaskChange } from '../model/types'
import { createTaskRequester, requireTask } from './boardRequests'
import { ApiError, apiBase, isRecord } from './session'

function broadcastTaskChange(id: string, revision: number, scope: string) {
  if (typeof BroadcastChannel === 'undefined') return
  let sender: BroadcastChannel | null = null
  try {
    sender = new BroadcastChannel(SYNC_CHANNEL_NAME)
    sender.postMessage({ entity: 'task', id, revision, scope })
  } catch { /* ignore BroadcastChannel errors after a succeeded mutation */ }
  finally { sender?.close() }
}

export function createStandBoard(getActor: () => string, apiBaseUrl?: string, teamId?: string): BoardServices<TaskChange | undefined> {
  const base = apiBaseUrl ? resolveSafeApiBaseUrl(apiBaseUrl) : apiBase(window.location.hostname)
  const syncScope = createSyncScope('stand', base, teamId)
  const taskRequest = createTaskRequester(base)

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
      broadcastTaskChange(created.id, created.revision, syncScope)
      return created
    },
    async updateTask({ taskId, expectedRevision, requestId, patch }) {
      const updated = requireTask(await taskRequest('/tasks/' + encodeURIComponent(taskId), {
        expectedRevision, requestId, actor: getActor(), patch,
      }))
      broadcastTaskChange(updated.id, updated.revision, syncScope)
      return updated
    },
    subscribe(entity, onChange) {
      if (typeof BroadcastChannel === 'undefined') return () => {}
      let receiver: BroadcastChannel
      try { receiver = new BroadcastChannel(SYNC_CHANNEL_NAME) }
      catch { return () => {} }
      receiver.onmessage = ({ data }: MessageEvent<{ entity?: string; scope?: unknown } & Partial<TaskChange>>) => {
        if (data?.entity !== entity || !isMatchingSyncScope(data.scope, syncScope)) return
        const { id, revision } = data
        onChange(typeof id === 'string' && typeof revision === 'number' ? { id, revision } : undefined)
      }
      return () => receiver.close()
    },
  }
}
