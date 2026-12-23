import { useEffect, useRef, useState } from 'react'
import { trackerText } from '../model/sections'
import type { Task } from '../model/types'
import { selectCopiedTaskId, setCopiedTaskId, useBoardDispatch, useBoardSelector } from '../store'

export function useTrackerCopy(task: Task) {
  const dispatch = useBoardDispatch()
  const copied = useBoardSelector(state => selectCopiedTaskId(state) === task.id)
  const [manualCopy, setManualCopy] = useState(false)
  const copyTimer = useRef<number>()

  useEffect(() => () => window.clearTimeout(copyTimer.current), [])

  async function copyForTracker() {
    if (manualCopy) { setManualCopy(false); return }
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(trackerText(task))
      setManualCopy(false)
      dispatch(setCopiedTaskId(task.id))
      window.clearTimeout(copyTimer.current)
      copyTimer.current = window.setTimeout(() => dispatch(setCopiedTaskId(null)), 2000)
    } catch {
      dispatch(setCopiedTaskId(null))
      setManualCopy(true)
    }
  }

  return { copied, manualCopy, copyForTracker }
}
