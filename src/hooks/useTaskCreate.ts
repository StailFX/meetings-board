import { useRef, useState, type MutableRefObject } from 'react'
import type { BoardServices, TaskChange, TaskCreateCommand } from '../model/types'
import { clearStatusMessage, setStatusMessage, useBoardDispatch } from '../store'
import type { BoardSyncState } from './useBoardSync'

export function useTaskCreate({
  services,
  syncRef,
}: {
  services: BoardServices<TaskChange | undefined>
  syncRef: MutableRefObject<BoardSyncState>
}) {
  const dispatch = useBoardDispatch()
  const [creating, setCreating] = useState(false)
  const creatingRef = useRef(false)

  const handleCreateTask = async (cmd: TaskCreateCommand): Promise<boolean> => {
    const state = syncRef.current
    if (!state.active || !services.createTask || creatingRef.current || state.saving) return false
    creatingRef.current = true
    state.saving = true
    state.writing = true
    state.ownWrite = null
    setCreating(true)
    dispatch(clearStatusMessage())
    let createdOk = false
    try {
      const created = await services.createTask(cmd)
      if (created && typeof created === 'object' && typeof created.id === 'string' && typeof created.revision === 'number') {
        state.ownWrite = { id: created.id, revision: created.revision }
      }
      createdOk = true
      if (state.active) dispatch(setStatusMessage({ text: 'Поручение создано' }))
    } catch (error) {
      if (state.active) {
        dispatch(setStatusMessage({
          text: error instanceof Error ? error.message : 'Не удалось создать поручение.',
          error: true,
        }))
      }
    } finally {
      state.writing = false
      const shouldRefresh = createdOk || state.refreshPending
      state.refreshPending = false
      if (shouldRefresh) await state.refreshActiveView?.()
      state.saving = false
      creatingRef.current = false
      setCreating(false)
    }
    return createdOk
  }

  return { creating, handleCreateTask }
}
