import { useEffect, useRef, useState, type MutableRefObject } from 'react'
import type { BoardServices, TaskChange, TaskCreateCommand } from '../model/types'
import { clearStatusMessage, setStatusMessage, useBoardDispatch } from '../store'
import type { BoardSyncState } from './useBoardSync'

export function useTaskCreate({
  services,
  syncRef,
  teamId,
}: {
  services: BoardServices<TaskChange | undefined>
  syncRef: MutableRefObject<BoardSyncState>
  teamId?: string
}) {
  const dispatch = useBoardDispatch()
  const [creating, setCreating] = useState(false)
  const creatingRef = useRef(false)
  const createSeqRef = useRef(0)

  useEffect(() => {
    createSeqRef.current += 1
    creatingRef.current = false
    setCreating(false)
  }, [teamId])

  const handleCreateTask = async (cmd: TaskCreateCommand): Promise<boolean> => {
    const state = syncRef.current
    if (!state.active || !services.createTask || creatingRef.current || state.saving) return false
    const epoch = state.scopeEpoch
    const seq = ++createSeqRef.current
    const isAlive = () => state.active && state.scopeEpoch === epoch
    creatingRef.current = true
    state.saving = true
    state.writing = true
    state.ownWrite = null
    setCreating(true)
    dispatch(clearStatusMessage())
    let createdOk = false
    try {
      const created = await services.createTask(cmd)
      if (!isAlive()) return false
      if (created && typeof created === 'object' && typeof created.id === 'string' && typeof created.revision === 'number') {
        state.ownWrite = { id: created.id, revision: created.revision }
      }
      createdOk = true
      dispatch(setStatusMessage({ text: 'Поручение создано' }))
    } catch (error) {
      if (isAlive()) {
        dispatch(setStatusMessage({
          text: error instanceof Error ? error.message : 'Не удалось создать поручение.',
          error: true,
        }))
      }
    } finally {
      if (state.scopeEpoch === epoch) {
        state.writing = false
        const shouldRefresh = createdOk || state.refreshPending
        state.refreshPending = false
        if (shouldRefresh) await state.refreshActiveView?.()
        if (state.scopeEpoch === epoch) state.saving = false
      }
      if (createSeqRef.current === seq) {
        creatingRef.current = false
        setCreating(false)
      }
    }
    return createdOk
  }

  return { creating, handleCreateTask }
}
