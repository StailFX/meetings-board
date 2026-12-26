import { useCallback, useRef, type MutableRefObject } from 'react'
import type { BoardContext } from '../model/boardTypes'
import { newRequestId, statusFeedback, taskAccess } from '../model/permissions'
import type { BoardServices, Task, TaskChange, TaskPatch, TaskStatus } from '../model/types'
import { clearStatusMessage, setBusyTaskId, setStatusMessage, useBoardDispatch } from '../store'
import type { BoardSyncState } from './useBoardSync'
import { useTaskCreate } from './useTaskCreate'

export function useBoardMutations({
  context,
  services,
  tasks,
  working,
  syncRef,
}: {
  context: BoardContext
  services: BoardServices<TaskChange | undefined>
  tasks: readonly Task[] | undefined
  working: boolean
  syncRef: MutableRefObject<BoardSyncState>
}) {
  const dispatch = useBoardDispatch()
  const { creating, handleCreateTask } = useTaskCreate({ services, syncRef })

  const update = async (task: Task, patch: TaskPatch, message: string): Promise<boolean> => {
    const state = syncRef.current
    if (!state.active || state.saving) return false
    state.saving = true
    state.writing = true
    state.ownWrite = null
    dispatch(setBusyTaskId(task.id))
    dispatch(clearStatusMessage())
    let ok = false
    try {
      const result = await services.updateTask({
        taskId: task.id,
        expectedRevision: task.revision,
        requestId: newRequestId(),
        patch,
      })
      if (result && typeof result === 'object' && 'revision' in result && typeof (result as { revision?: unknown }).revision === 'number') {
        state.ownWrite = { id: task.id, revision: (result as { revision: number }).revision }
      }
      ok = true
      if (state.active) dispatch(setStatusMessage({ text: message }))
    } catch (error) {
      if (state.active) {
        dispatch(setStatusMessage({
          text: error instanceof Error ? error.message : 'Не удалось сохранить поручение. Повторите действие.',
          error: true,
        }))
      }
    } finally {
      state.writing = false
      state.refreshPending = false
      await state.refreshActiveView?.()
      state.saving = false
      dispatch(setBusyTaskId(null))
    }
    return ok
  }

  const updateRef = useRef(update)
  updateRef.current = update

  const handleTaskUpdate = useCallback(
    (task: Task, patch: TaskPatch, message: string) => updateRef.current(task, patch, message),
    [],
  )

  const handleDropTask = useCallback((droppedId: string, target: TaskStatus) => {
    const task = tasks?.find(t => t.id === droppedId)
    if (!task || working || !taskAccess(task, context).targets.includes(target)) return
    void updateRef.current(task, { status: target }, statusFeedback(task.status, target))
  }, [context, tasks, working])

  return { creating, handleTaskUpdate, handleDropTask, handleCreateTask }
}
