import { Button, ConfirmDialog, Dialog, TextArea } from '@replica/ui'
import { useState } from 'react'
import { FormRow } from '../styles/forms.styles'

export function RejectTaskDialog({
  locked,
  onClose,
  onReject,
}: {
  locked: boolean
  onClose: () => void
  onReject: (reason: string) => Promise<boolean>
}) {
  const [reason, setReason] = useState('')

  return (
    <Dialog
      open
      onClose={() => { if (!locked) onClose() }}
      title="Отклонить назначение?"
      description="Вы можете кратко указать причину — её увидят ведущий и команда в сводке."
    >
      <form
        style={{ display: 'grid', gap: 12 }}
        onSubmit={event => {
          event.preventDefault()
          if (locked) return
          void onReject(reason.trim()).then(ok => {
            if (ok) onClose()
          })
        }}
      >
        <TextArea
          label="Причина (необязательно)"
          disabled={locked}
          minRows={2}
          maxRows={5}
          maxLength={500}
          autosize
          value={reason}
          placeholder="Например, этим занимается другой отдел или задача уже закрыта"
          onValueChange={setReason}
        />
        <FormRow style={{ justifyContent: 'flex-end' }}>
          <Button type="button" variant="secondary" disabled={locked} onClick={onClose}>
            Отмена
          </Button>
          <Button type="submit" variant="danger" loading={locked} disabled={locked}>
            Отклонить поручение
          </Button>
        </FormRow>
      </form>
    </Dialog>
  )
}

export function ArchiveTaskDialog({
  title,
  locked,
  onClose,
  onConfirm,
}: {
  title: string
  locked: boolean
  onClose: () => void
  onConfirm: () => void
}) {
  return (
    <ConfirmDialog
      open
      onClose={onClose}
      title={`Перенести «${title}» в архив?`}
      description="Поручение скроется с активной доски и из счётчиков, но его всегда можно восстановить из вкладки «Архив»."
      confirmLabel="В архив"
      disabled={locked}
      onConfirm={() => {
        onClose()
        onConfirm()
      }}
    />
  )
}
