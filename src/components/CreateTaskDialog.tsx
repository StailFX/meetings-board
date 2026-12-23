import { Button, DatePicker, Dialog, Select, TextArea, TextField } from '@replica/ui'
import { useCreateTaskForm } from '../hooks/useCreateTaskForm'
import type { BoardContext } from '../model/boardTypes'
import type { TaskCreateCommand } from '../model/types'
import { FormRow } from '../styles/forms.styles'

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
  const {
    title, setTitle, assigneeId, setAssigneeId, assigneeName, setAssigneeName,
    dueDate, setDueDate, notes, setNotes, teamAssignees, handleSubmit,
  } = useCreateTaskForm({ open, context, creating, onClose, onCreate })

  if (!open) return null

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
