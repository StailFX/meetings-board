import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import type { BoardServices, Task, TaskChange } from '../domain/types'
import {
  selectBusyTaskId,
  selectStatusMessage,
  selectTrackerCopyEnabled,
  setTrackerCopyEnabled,
  useBoardDispatch,
  useBoardSelector,
} from '../store'
import type { BoardContext, BoardReadError } from './types'
import { detailId } from './urlHelpers'
import { useBoardMutations } from './useBoardMutations'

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
  const { signal } = context
  const [prevTaskId, setPrevTaskId] = useState(taskId)
  const [tasks, setTasks] = useState<readonly Task[] | undefined>(context.initialTasks)
  const [readError, setReadError] = useState<BoardReadError | null>(null)
  const request = useRef(0)
  const active = useRef(false)
  const saving = useRef(false)
  const writing = useRef(false)
  const ownWrite = useRef<TaskChange | null>(null)

  if (prevTaskId !== taskId) {
    setPrevTaskId(taskId)
    setTasks(undefined)
    setReadError(null)
  }

  useEffect(() => {
    dispatch(setTrackerCopyEnabled(trackerCopyEnabled))
  }, [dispatch, trackerCopyEnabled])

  const reload = useCallback(async () => {
    if (!active.current || signal?.aborted) return
    const requestId = ++request.current
    try {
      const task = taskId ? await services.getTask(taskId, signal) : undefined
      const result = taskId ? (task ? [task] : []) : await services.listTasks({}, signal)
      if (request.current === requestId) {
        setTasks(result)
        setReadError(null)
      }
    } catch (error) {
      if (request.current === requestId) setReadError(toReadError(error))
    }
  }, [services, signal, taskId])

  useEffect(() => {
    if (signal?.aborted) return
    active.current = true
    let foregroundRead: { seq: number; promise: Promise<void> } | undefined
    const startForeground = () => {
      const promise = reload()
      const current = { seq: request.current, promise }
      foregroundRead = current
      void promise.finally(() => { if (foregroundRead === current) foregroundRead = undefined })
    }
    startForeground()
    const unsubscribe = services.subscribe?.('task', change => {
      if (writing.current) return
      if (change && ownWrite.current && change.id === ownWrite.current.id && change.revision === ownWrite.current.revision) {
        ownWrite.current = null
        return
      }
      void reload()
    })
    const refreshVisible = () => {
      if (rootRef?.current?.isConnected === false || document.visibilityState !== 'visible' || saving.current) return
      if (foregroundRead && foregroundRead.seq === request.current) return
      startForeground()
    }
    window.addEventListener('focus', refreshVisible)
    document.addEventListener('visibilitychange', refreshVisible)
    function disconnect() {
      if (!active.current) return
      active.current = false
      request.current++
      ownWrite.current = null
      unsubscribe?.()
      window.removeEventListener('focus', refreshVisible)
      document.removeEventListener('visibilitychange', refreshVisible)
    }
    signal?.addEventListener('abort', disconnect, { once: true })
    return () => { signal?.removeEventListener('abort', disconnect); disconnect() }
  }, [reload, rootRef, services, signal])

  const working = Boolean(busyTaskId)
  const mutations = useBoardMutations({
    context, services, tasks, working, reload,
    refs: { active, saving, writing, ownWrite },
  })

  return {
    taskId, tasks, readError, feedback, working, reload,
    effectiveTrackerCopy: trackerCopyEnabled && storeTrackerCopyEnabled,
    ...mutations,
  }
}
