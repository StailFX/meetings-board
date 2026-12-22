import { Button, DatePicker, TextArea, TextField } from '@replica/ui'
import { useState, type FormEvent } from 'react'
import type { Task, TaskPatch } from '../domain/types'
import { EditFormGrid, FormRow } from '../styles/forms.styles'
import { isSafeExternalUrl } from './urlHelpers'

function buildEditPatch(
  task: Task,
  fields: { title: string; dueDate: string | null; notes: string; extKey: string; extUrl: string },
): TaskPatch {
  const nextDueDate = fields.dueDate || null
  const nextNotes = fields.notes.trim() || null
  const nextExternalRef = fields.extKey || fields.extUrl
    ? { ...(fields.extKey ? { key: fields.extKey } : {}), ...(fields.extUrl ? { url: fields.extUrl } : {}) }
    : null
  const currentExternalRef = task.externalRef?.key || task.externalRef?.url
    ? {
        ...(task.externalRef.key ? { key: task.externalRef.key } : {}),
        ...(task.externalRef.url ? { url: task.externalRef.url } : {}),
      }
    : null
  const sameExternalRef =
    (nextExternalRef === null && currentExternalRef === null) ||
    (nextExternalRef !== null &&
      currentExternalRef !== null &&
      nextExternalRef.key === currentExternalRef.key &&
      nextExternalRef.url === currentExternalRef.url)

  const patch: TaskPatch = {}
  if (fields.title !== task.title) patch.title = fields.title
  if (nextDueDate !== (task.dueDate ?? null)) patch.dueDate = nextDueDate
  if (nextNotes !== (task.notes ?? null)) patch.notes = nextNotes
  if (!sameExternalRef) patch.externalRef = nextExternalRef
  return patch
}

export function TaskEditForm({
  task,
  effectiveDate,
  locked,
  onSave,
  onCancel,
}: {
  task: Task
  effectiveDate: string
  locked: boolean
  onSave: (patch: TaskPatch) => Promise<boolean>
  onCancel: () => void
}) {
  const [title, setTitle] = useState(task.title)
  const [dueDate, setDueDate] = useState<string | null>(task.dueDate ?? null)
  const [notes, setNotes] = useState(task.notes ?? '')
  const [extKey, setExtKey] = useState(task.externalRef?.key ?? '')
  const [extUrl, setExtUrl] = useState(task.externalRef?.url ?? '')
  const [extUrlError, setExtUrlError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (locked) return
    const trimmedTitle = title.trim()
    if (!trimmedTitle) return
    const trimmedKey = extKey.trim()
    const trimmedUrl = extUrl.trim()
    if (trimmedUrl && !isSafeExternalUrl(trimmedUrl)) {
      setExtUrlError('Ссылка должна начинаться с http:// или https://')
      return
    }
    setExtUrlError(null)
    const patch = buildEditPatch(task, {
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
    const ok = await onSave(patch)
    if (ok) onCancel()
  }

  return (
    <EditFormGrid aria-label="Редактирование поручения" onSubmit={e => void handleSubmit(e)}>
      <TextField
        label="Формулировка"
        required
        maxLength={3000}
        disabled={locked}
        value={title}
        onValueChange={setTitle}
      />
      <DatePicker
        label="Срок"
        disabled={locked}
        today={effectiveDate}
        value={dueDate}
        onChange={setDueDate}
        clearable
      />
      <TextArea
        label="Заметка"
        disabled={locked}
        minRows={2}
        maxRows={6}
        autosize
        value={notes}
        placeholder="Краткий контекст, договорённости или уточнения"
        onValueChange={setNotes}
      />
      <FormRow className="rb-tracker-fields">
        <TextField
          label="Ключ во внешнем трекере"
          disabled={locked}
          value={extKey}
          placeholder="Например, REP-42"
          onValueChange={setExtKey}
        />
        <TextField
          label="Ссылка на внешний трекер"
          disabled={locked}
          value={extUrl}
          error={extUrlError ?? undefined}
          placeholder="https://…"
          onValueChange={value => {
            setExtUrl(value)
            if (extUrlError) setExtUrlError(null)
          }}
        />
      </FormRow>
      <FormRow>
        <Button type="submit" variant="primary" size="sm" disabled={locked || !title.trim()}>
          Сохранить изменения
        </Button>
        <Button type="button" variant="secondary" size="sm" disabled={locked} onClick={onCancel}>
          Отмена
        </Button>
      </FormRow>
    </EditFormGrid>
  )
}
