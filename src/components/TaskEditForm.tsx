import { Button, DatePicker, TextArea, TextField } from '@replica/ui'
import { useTaskEditForm } from '../hooks/useTaskEditForm'
import type { Task, TaskPatch } from '../model/types'
import { EditFormGrid, FormRow } from '../styles/forms.styles'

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
  onSave: (patch: TaskPatch, expectedRevision: number) => Promise<boolean>
  onCancel: () => void
}) {
  const {
    stale, title, setTitle, dueDate, setDueDate, notes, setNotes,
    extKey, setExtKey, extUrl, changeExtUrl, extUrlError, handleSubmit,
  } = useTaskEditForm({ task, locked, onSave, onCancel })

  return (
    <EditFormGrid aria-label="Редактирование поручения" onSubmit={e => void handleSubmit(e)}>
      {stale && (
        <p role="alert">Поручение изменилось. Скопируйте нужные правки и нажмите «Отмена», чтобы увидеть новую версию.</p>
      )}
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
          onValueChange={changeExtUrl}
        />
      </FormRow>
      <FormRow>
        <Button type="submit" variant="primary" size="sm" disabled={locked || stale || !title.trim()}>
          Сохранить изменения
        </Button>
        <Button type="button" variant="secondary" size="sm" disabled={locked} onClick={onCancel}>
          Отмена
        </Button>
      </FormRow>
    </EditFormGrid>
  )
}
