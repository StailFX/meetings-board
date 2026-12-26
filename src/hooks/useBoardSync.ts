import { useEffect, useRef, type MutableRefObject, type RefObject } from 'react'
import type { BoardServices, TaskChange } from '../model/types'

export type BoardSyncState = {
  request: number
  scopeEpoch: number
  active: boolean
  saving: boolean
  writing: boolean
  ownWrite: TaskChange | null
}

export function useBoardSync({
  services,
  signal,
  rootRef,
  reload,
  syncRef,
  teamId,
  onDisconnect,
}: {
  services: BoardServices<TaskChange | undefined>
  signal?: AbortSignal
  rootRef?: RefObject<HTMLElement>
  reload: () => Promise<void>
  syncRef: MutableRefObject<BoardSyncState>
  teamId?: string
  onDisconnect?: () => void
}) {
  const onDisconnectRef = useRef(onDisconnect)
  onDisconnectRef.current = onDisconnect
  useEffect(() => {
    if (signal?.aborted) return
    const state = syncRef.current
    state.active = true
    let foregroundRead: { seq: number; promise: Promise<void> } | undefined

    const startForeground = () => {
      const promise = reload()
      const current = { seq: state.request, promise }
      foregroundRead = current
      void promise.finally(() => { if (foregroundRead === current) foregroundRead = undefined })
    }

    startForeground()
    const unsubscribe = services.subscribe?.('task', change => {
      if (state.writing) return
      if (change && state.ownWrite && change.id === state.ownWrite.id && change.revision === state.ownWrite.revision) {
        state.ownWrite = null
        return
      }
      void reload()
    })

    const refreshVisible = () => {
      if (rootRef?.current?.isConnected === false || document.visibilityState !== 'visible' || state.saving) return
      if (foregroundRead && foregroundRead.seq === state.request) return
      startForeground()
    }

    window.addEventListener('focus', refreshVisible)
    document.addEventListener('visibilitychange', refreshVisible)

    function disconnect() {
      if (!state.active) return
      state.active = false
      state.request++
      state.scopeEpoch++
      state.saving = false
      state.writing = false
      state.ownWrite = null
      onDisconnectRef.current?.()
      unsubscribe?.()
      window.removeEventListener('focus', refreshVisible)
      document.removeEventListener('visibilitychange', refreshVisible)
    }

    signal?.addEventListener('abort', disconnect, { once: true })
    return () => { signal?.removeEventListener('abort', disconnect); disconnect() }
  }, [reload, rootRef, services, signal, syncRef, teamId])
}
