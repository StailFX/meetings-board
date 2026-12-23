import { resolveSafeApiBaseUrl } from '../brojsRuntime'
import { samePersonName } from '../model/sections'
import type { BoardServices, TaskChange } from '../model/types'
import { createTaskRequester, requireTask } from './boardRequests'
import { ApiError, apiBase, isRecord } from './session'

const channelName = 'replica-sync-v1'

function broadcastTaskChange(id: string, revision: number) {
  if (typeof BroadcastChannel === 'undefined') return
  const sender = new BroadcastChannel(channelName)
  try { sender.postMessage({ entity: 'task', id, revision }) }
  finally { sender.close() }
}

export function createStandBoard(getActor: () => string, apiBaseUrl?: string): BoardServices<TaskChange | undefined> {
  const base = apiBaseUrl ? resolveSafeApiBaseUrl(apiBaseUrl) : apiBase(window.location.hostname)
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
