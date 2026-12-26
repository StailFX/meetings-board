import { useEffect, useRef, useState } from 'react'
import type { BoardContext } from '../model/boardTypes'
import { loadAssignees, type Assignee } from '../standBoard'

export function useAssignmentDirectory(context: BoardContext, currentId?: string | null) {
  const [attempt, setAttempt] = useState(0)
  const [members, setMembers] = useState<Assignee[]>()
  const [failed, setFailed] = useState(false)
  const { apiBaseUrl, signal, onUnauthorized } = context
  const teamId = context.auth?.team?.id
  const onUnauthorizedRef = useRef(onUnauthorized)
  onUnauthorizedRef.current = onUnauthorized

  useEffect(() => {
    setMembers(undefined)
    setFailed(false)
  }, [teamId, apiBaseUrl])

  useEffect(() => {
    if (!attempt || signal?.aborted) return
    const controller = new AbortController()
    let active = true
    const abort = () => controller.abort()
    signal?.addEventListener('abort', abort, { once: true })
    const timeout = window.setTimeout(abort, 20000)
    loadAssignees(apiBaseUrl, controller.signal, () => onUnauthorizedRef.current?.())
      .then(result => {
        if (!controller.signal.aborted) {
          setMembers(result.filter(member => member.id !== currentId))
        }
      })
      .catch(() => {
        if (!signal?.aborted && active) setFailed(true)
      })
      .finally(() => window.clearTimeout(timeout))
    return () => {
      active = false
      window.clearTimeout(timeout)
      signal?.removeEventListener('abort', abort)
      abort()
    }
  }, [attempt, apiBaseUrl, currentId, signal, teamId])

  return {
    active: attempt > 0,
    members,
    failed,
    open: () => setAttempt(1),
    retry: () => { setFailed(false); setAttempt(cur => cur + 1) },
    reset: () => { setAttempt(0); setMembers(undefined); setFailed(false) },
  }
}

export function useCreateAssignees(open: boolean, context: BoardContext) {
  const [teamAssignees, setTeamAssignees] = useState<Assignee[]>([])
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  const hasAuth = Boolean(context.auth)
  const { apiBaseUrl, signal, onUnauthorized } = context
  const scopeKey = `${context.auth?.team?.id ?? ''}|${apiBaseUrl ?? ''}`
  const onUnauthorizedRef = useRef(onUnauthorized)
  onUnauthorizedRef.current = onUnauthorized

  useEffect(() => {
    setTeamAssignees([])
    setLoadedKey(null)
  }, [scopeKey])

  useEffect(() => {
    if (!open || !hasAuth || loadedKey === scopeKey || signal?.aborted) return
    const controller = new AbortController()
    const abort = () => controller.abort()
    signal?.addEventListener('abort', abort, { once: true })
    loadAssignees(apiBaseUrl, controller.signal, () => onUnauthorizedRef.current?.())
      .then(list => {
        if (!controller.signal.aborted) { setTeamAssignees(list); setLoadedKey(scopeKey) }
      })
      .catch(() => { /* Keep loadedKey unset so reopening retries after transient errors. */ })
    return () => { signal?.removeEventListener('abort', abort); controller.abort() }
  }, [open, hasAuth, apiBaseUrl, signal, loadedKey, scopeKey])

  return teamAssignees
}
