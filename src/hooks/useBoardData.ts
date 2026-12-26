import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import type { BoardContext, BoardReadError } from '../model/boardTypes'
import type { BoardServices, Task, TaskChange } from '../model/types'
import { detailId } from '../model/urlHelpers'
import {
  clearStatusMessage,
  selectBusyTaskId,
  selectStatusMessage,
  selectTrackerCopyEnabled,
  setBusyTaskId,
  setTrackerCopyEnabled,
  useBoardDispatch,
  useBoardSelector,
} from '../store'
import { useBoardMutations } from './useBoardMutations'
import { useBoardSync, type BoardSyncState } from './useBoardSync'

function toReadError(error: unknown): BoardReadError {
  const status = error && typeof error === 'object' && 'status' in error
    ? (error as { status?: unknown }).status
    : undefined
  const unauthorized = status === 401 ||
    (error instanceof Error && /сессия истекла|войдите|требуется вход/i.test(error.message))
  return {
    unauthorized,
    message: unauthorized ? 'Войдите в команду, чтобы увидеть поручения.' : 'Не удалось загрузить поручения.',
  }
}

export function useBoardData({
  context,
  services,
  trackerCopyEnabled,
  rootRef,
}: {
  context: BoardContext
  services: BoardServices<TaskChange | undefined>
  trackerCopyEnabled: boolean
  rootRef?: RefObject<HTMLElement>
}) {
  const dispatch = useBoardDispatch()
  const feedback = useBoardSelector(selectStatusMessage)
  const busyTaskId = useBoardSelector(selectBusyTaskId)
  const storeTrackerCopyEnabled = useBoardSelector(selectTrackerCopyEnabled)
  const taskId = detailId(context.route)
  const teamId = context.auth?.team?.id
  const { signal } = context
  const [prevScope, setPrevScope] = useState(() => `${teamId ?? ''}|${taskId ?? ''}`)
  const [tasks, setTasks] = useState<readonly Task[] | undefined>(context.initialTasks)
  const [readError, setReadError] = useState<BoardReadError | null>(null)
  const syncRef = useRef<BoardSyncState>({
    request: 0, scopeEpoch: 0, active: false, saving: false, writing: false, ownWrite: null,
  })
  const prevTeamRef = useRef(teamId)

  const scopeKey = `${teamId ?? ''}|${taskId ?? ''}`
  if (prevScope !== scopeKey) {
    setPrevScope(scopeKey)
    setTasks(undefined)
    setReadError(null)
  }

  useEffect(() => {
    if (prevTeamRef.current === teamId) return
    prevTeamRef.current = teamId
    dispatch(clearStatusMessage()); dispatch(setBusyTaskId(null))
  }, [dispatch, teamId])

  useEffect(() => { dispatch(setTrackerCopyEnabled(trackerCopyEnabled)) }, [dispatch, trackerCopyEnabled])

  const reload = useCallback(async () => {
    const state = syncRef.current
    if (!state.active || signal?.aborted) return
    const requestId = ++state.request
    try {
      const task = taskId ? await services.getTask(taskId, signal) : undefined
      const result = taskId ? (task ? [task] : []) : await services.listTasks({}, signal)
      if (state.request === requestId) {
        setTasks(result)
        setReadError(null)
      }
    } catch (error) {
      if (state.request === requestId) setReadError(toReadError(error))
    }
  }, [services, signal, taskId])

  const handleDisconnect = useCallback(() => { dispatch(setBusyTaskId(null)) }, [dispatch])
  useBoardSync({ services, signal, rootRef, reload, syncRef, teamId, onDisconnect: handleDisconnect })

  const working = Boolean(busyTaskId)
  const mutations = useBoardMutations({ context, services, tasks, working, reload, syncRef })

  return {
    taskId, tasks, readError, feedback, working, reload,
    effectiveTrackerCopy: trackerCopyEnabled && storeTrackerCopyEnabled,
    ...mutations,
  }
}
