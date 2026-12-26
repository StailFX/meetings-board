import { useState, type FormEvent } from 'react'
import { buildEditPatch } from '../model/taskEdit'
import type { Task, TaskPatch } from '../model/types'
import { isSafeExternalUrl } from '../model/urlHelpers'

export function useTaskEditForm({
  task,
  locked,
  onSave,
  onCancel,
}: {
  task: Task
  locked: boolean
  onSave: (patch: TaskPatch, expectedRevision: number) => Promise<boolean>
  onCancel: () => void
}) {
  const [baseTask] = useState(task)
  const stale = baseTask.revision !== task.revision
  const [title, setTitle] = useState(baseTask.title)
  const [dueDate, setDueDate] = useState<string | null>(baseTask.dueDate ?? null)
  const [notes, setNotes] = useState(baseTask.notes ?? '')
  const [extKey, setExtKey] = useState(baseTask.externalRef?.key ?? '')
  const [extUrl, setExtUrl] = useState(baseTask.externalRef?.url ?? '')
  const [extUrlError, setExtUrlError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (locked || stale) return
    const trimmedTitle = title.trim()
    if (!trimmedTitle) return
    const trimmedKey = extKey.trim()
    const trimmedUrl = extUrl.trim()
    if (trimmedUrl && !isSafeExternalUrl(trimmedUrl)) {
      setExtUrlError('Ссылка должна начинаться с http:// или https://')
      return
    }
    setExtUrlError(null)
    const patch = buildEditPatch(baseTask, {
      title: trimmedTitle,
      dueDate,
      notes,
      extKey: trimmedKey,
      extUrl: trimmedUrl,
    })
    if (Object.keys(patch).length === 0) {
      onCancel()
      return
    }
    const ok = await onSave(patch, baseTask.revision)
    if (ok) onCancel()
  }

  function changeExtUrl(value: string) {
    setExtUrl(value)
    if (extUrlError) setExtUrlError(null)
  }

  return {
    stale, title, setTitle, dueDate, setDueDate, notes, setNotes,
    extKey, setExtKey, extUrl, changeExtUrl, extUrlError, handleSubmit,
  }
}
