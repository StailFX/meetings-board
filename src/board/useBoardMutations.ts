import { useCallback, useRef, useState, type MutableRefObject } from 'react'
import type { BoardServices, Task, TaskChange, TaskCreateCommand, TaskPatch, TaskStatus } from '../domain/types'
import { clearStatusMessage, setBusyTaskId, setStatusMessage, useBoardDispatch } from '../store'
import { newRequestId, statusFeedback, taskAccess } from './permissions'
import type { BoardContext } from './types'

export type BoardMutationRefs = {
  active: MutableRefObject<boolean>
  saving: MutableRefObject<boolean>
  writing: MutableRefObject<boolean>
  ownWrite: MutableRefObject<TaskChange | null>
}

export function useBoardMutations({
  context,
  services,
  tasks,
  working,
  reload,
  refs,
}: {
  context: BoardContext
  services: BoardServices<TaskChange | undefined>
  tasks: readonly Task[] | undefined
  working: boolean
  reload: () => Promise<void>
  refs: BoardMutationRefs
}) {
  const dispatch = useBoardDispatch()
  const [creating, setCreating] = useState(false)
  const creatingRef = useRef(false)
  const { active, saving, writing, ownWrite } = refs

  const update = async (task: Task, patch: TaskPatch, message: string): Promise<boolean> => {
    if (!active.current || saving.current) return false
    saving.current = true
    writing.current = true
    ownWrite.current = null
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
        ownWrite.current = { id: task.id, revision: (result as { revision: number }).revision }
      }
      ok = true
      if (active.current) dispatch(setStatusMessage({ text: message }))
    } catch (error) {
      if (active.current) {
        dispatch(setStatusMessage({
          text: error instanceof Error ? error.message : 'Не удалось сохранить поручение. Повторите действие.',
          error: true,
        }))
      }
    } finally {
      writing.current = false
      await reload()
      saving.current = false
      dispatch(setBusyTaskId(null))
    }
    return ok
  }

  const handleCreateTask = async (cmd: TaskCreateCommand): Promise<boolean> => {
    if (!active.current || !services.createTask || creatingRef.current || saving.current) return false
    creatingRef.current = true
    saving.current = true
    writing.current = true
    ownWrite.current = null
    setCreating(true)
    dispatch(clearStatusMessage())
    let createdOk = false
    try {
      const created = await services.createTask(cmd)
      if (created && typeof created === 'object' && typeof created.id === 'string' && typeof created.revision === 'number') {
        ownWrite.current = { id: created.id, revision: created.revision }
      }
      createdOk = true
      if (active.current) dispatch(setStatusMessage({ text: 'Поручение создано' }))
    } catch (error) {
      if (active.current) {
        dispatch(setStatusMessage({
          text: error instanceof Error ? error.message : 'Не удалось создать поручение.',
          error: true,
        }))
      }
    } finally {
      writing.current = false
      if (createdOk) await reload()
      saving.current = false
      creatingRef.current = false
      setCreating(false)
    }
    return createdOk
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
