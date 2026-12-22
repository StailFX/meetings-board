import { Button, Select } from '@replica/ui'
import type { Task, TaskPatch, TaskStatus } from '../domain/types'
import { CardActions, PendingNote } from '../styles/card.styles'
import { BoardIcon, SourceLink } from '../styles/links'
import { AssignmentControl } from './AssignmentControl'
import { statusFeedback, statusLabels } from './permissions'
import type { BoardContext } from './types'

export function TaskCardActions({
  task,
  context,
  detail,
  locked,
  copied,
  trackerCopyEnabled,
  manager,
  canRespond,
  canChangeStatus,
  targets,
  onApplyUpdate,
  onOpenReject,
  onOpenEdit,
  onOpenArchive,
  onCopyForTracker,
}: {
  task: Task
  context: BoardContext
  detail: boolean
  locked: boolean
  copied: boolean
  trackerCopyEnabled: boolean
  manager: boolean
  canRespond: boolean
  canChangeStatus: boolean
  targets: readonly TaskStatus[]
  onApplyUpdate: (patch: TaskPatch, message: string) => Promise<boolean>
  onOpenReject: () => void
  onOpenEdit: () => void
  onOpenArchive: () => void
  onCopyForTracker: () => void
}) {
  const pending = task.assignmentState === 'pending'
  const rejected = task.assignmentState === 'rejected'
  const archived = Boolean(task.archived)

  return (
    <CardActions className="rb-actions">
      {canRespond && pending && !archived && (
        <>
          <Button
            className="rb-button"
            variant="primary"
            type="button"
            disabled={locked}
            iconLeft={<BoardIcon name="check" />}
            onClick={() => void onApplyUpdate({ assignmentState: 'accepted' }, 'Поручение принято')}
          >
            Принять поручение
          </Button>
          <Button
            className="rb-button rb-secondary"
            variant="secondary"
            type="button"
            disabled={locked}
            iconLeft={<BoardIcon name="decline" />}
            onClick={onOpenReject}
          >
            Отклонить
          </Button>
        </>
      )}
      {context.auth && !task.assigneeUserId && (detail || (!archived && !rejected)) && (
        <PendingNote className="rb-muted rb-pending-note">
          {detail ? 'Исполнитель не привязан к участнику команды.' : 'Исполнитель не привязан к участнику'}
          {detail && !manager && ' Обратитесь к владельцу или ведущему.'}
        </PendingNote>
      )}
      {!canRespond && pending && task.assigneeUserId && task.assignee && (
        <PendingNote className="rb-muted rb-pending-note">Подтверждает {task.assignee}</PendingNote>
      )}
      {targets.length > 0 && (
        <Select
          className="rb-status-select"
          aria-label={`Статус поручения: ${task.title}`}
          size="sm"
          disabled={locked}
          value={task.status}
          options={[task.status, ...targets].map(value => ({ value, label: statusLabels[value] }))}
          onChange={value => {
            const target = targets.find(status => status === value)
            if (!locked && target) void onApplyUpdate({ status: target }, statusFeedback(task.status, target))
          }}
        />
      )}
      {detail && manager && !archived && (
        <AssignmentControl
          key={task.revision}
          context={context}
          currentId={task.assigneeUserId}
          locked={locked}
          onAssign={assigneeUserId => void onApplyUpdate({ assigneeUserId }, 'Поручение отправлено на принятие')}
        />
      )}
      {detail && canChangeStatus && (
        <Button className="rb-button rb-secondary" variant="secondary" type="button" disabled={locked} onClick={onOpenEdit}>
          Редактировать
        </Button>
      )}
      {detail && canChangeStatus && (
        <Button
          className="rb-button rb-secondary"
          variant="secondary"
          type="button"
          disabled={locked}
          onClick={() => archived ? void onApplyUpdate({ archived: false }, 'Поручение восстановлено из архива') : onOpenArchive()}
        >
          {archived ? 'Восстановить из архива' : 'В архив'}
        </Button>
      )}
      {task.source && <SourceLink source={task.source} navigation={context} />}
      {detail && trackerCopyEnabled && (
        <Button
          className="rb-button rb-secondary"
          variant="secondary"
          type="button"
          iconLeft={<BoardIcon name={copied ? 'check' : 'copy'} />}
          onClick={onCopyForTracker}
        >
          {copied ? 'Скопировано' : 'Скопировать для трекера'}
        </Button>
      )}
    </CardActions>
  )
}
