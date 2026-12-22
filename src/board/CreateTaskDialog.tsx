import { Button, DatePicker, Dialog, Select, TextArea, TextField } from '@replica/ui'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { TaskCreateCommand } from '../domain/types'
import { loadAssignees, type Assignee } from '../standBoard'
import { FormRow } from '../styles/forms.styles'
import { newRequestId } from './permissions'
import type { BoardContext } from './types'

export function CreateTaskDialog({
  open,
  context,
  effectiveDate,
  creating,
  onClose,
  onCreate,
}: {
  open: boolean
  context: BoardContext
  effectiveDate: string
  creating: boolean
  onClose: () => void
  onCreate: (cmd: TaskCreateCommand) => Promise<boolean>
}) {
  const [title, setTitle] = useState('')
  const [assigneeId, setAssigneeId] = useState('')
  const [assigneeName, setAssigneeName] = useState('')
  const [dueDate, setDueDate] = useState<string | null>(null)
  const [notes, setNotes] = useState('')
  const [teamAssignees, setTeamAssignees] = useState<Assignee[]>([])
  const [assigneesLoaded, setAssigneesLoaded] = useState(false)
  const hasAuth = Boolean(context.auth)
  const { apiBaseUrl, signal, onUnauthorized } = context
  const onUnauthorizedRef = useRef(onUnauthorized)
  onUnauthorizedRef.current = onUnauthorized

  useEffect(() => {
    if (!open || !hasAuth || assigneesLoaded || signal?.aborted) return
    const controller = new AbortController()
    const abort = () => controller.abort()
    signal?.addEventListener('abort', abort, { once: true })
    loadAssignees(apiBaseUrl, controller.signal, () => onUnauthorizedRef.current?.())
      .then(list => {
        if (!controller.signal.aborted) { setTeamAssignees(list); setAssigneesLoaded(true) }
      })
      .catch(() => { /* Keep assigneesLoaded false so reopening retries after transient errors. */ })
    return () => { signal?.removeEventListener('abort', abort); controller.abort() }
  }, [open, hasAuth, apiBaseUrl, signal, assigneesLoaded])

  if (!open) return null

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (creating || !title.trim()) return
    const picked = teamAssignees.find(m => m.id === assigneeId)
    const cmd: TaskCreateCommand = {
      requestId: newRequestId(),
      title: title.trim(),
      ...(picked
        ? { assigneeUserId: picked.id, assignee: picked.name }
        : assigneeName.trim() ? { assignee: assigneeName.trim() } : {}),
      ...(dueDate ? { dueDate } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    }
    if (await onCreate(cmd)) {
      onClose()
      setTitle(''); setAssigneeId(''); setAssigneeName(''); setDueDate(null); setNotes('')
    }
  }

  return (
    <Dialog
      open
      onClose={() => { if (!creating) onClose() }}
      title="Новое поручение"
      description="Создайте поручение вручную — оно сразу появится на командной доске."
    >
      <form onSubmit={e => void handleSubmit(e)} style={{ display: 'grid', gap: 12 }}>
        <TextField
          label="Формулировка"
          required
          maxLength={3000}
          disabled={creating}
          value={title}
          placeholder="Например, подготовить обновлённую смету"
          onValueChange={setTitle}
        />
        {context.auth && teamAssignees.length > 0 ? (
          <Select
            label="Исполнитель"
            disabled={creating}
            value={assigneeId}
            onChange={setAssigneeId}
            options={[
              { value: '', label: 'Без исполнителя (взять в работу сразу)' },
              ...teamAssignees.map(m => ({ value: m.id, label: m.name })),
            ]}
          />
        ) : (
          <TextField
            label="Исполнитель"
            disabled={creating}
            value={assigneeName}
            placeholder="Имя исполнителя (необязательно)"
            onValueChange={setAssigneeName}
          />
        )}
        <DatePicker label="Срок" disabled={creating} today={effectiveDate} value={dueDate} onChange={setDueDate} clearable />
        <TextArea
          label="Заметка (необязательно)"
          disabled={creating}
          minRows={2}
          maxRows={5}
          autosize
          value={notes}
          placeholder="Контекст, критерии готовности или ссылка"
          onValueChange={setNotes}
        />
        <FormRow style={{ justifyContent: 'flex-end', marginTop: 4 }}>
          <Button type="button" variant="secondary" disabled={creating} onClick={onClose}>Отмена</Button>
          <Button type="submit" variant="primary" loading={creating} disabled={!title.trim()}>Создать поручение</Button>
        </FormRow>
      </form>
    </Dialog>
  )
}
