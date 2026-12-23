import { Button } from '@replica/ui'
import type { BoardContext } from '../model/boardTypes'
import type { TaskCardState } from '../model/permissions'
import type { Task, TaskPatch } from '../model/types'
import { AssignmentControl } from './AssignmentControl'

export function TaskDetailActions({
  task,
  context,
  locked,
  cardState,
  onApplyUpdate,
  onOpenEdit,
  onOpenArchive,
}: {
  task: Task
  context: BoardContext
  locked: boolean
  cardState: TaskCardState
  onApplyUpdate: (patch: TaskPatch, message: string) => Promise<boolean>
  onOpenEdit: () => void
  onOpenArchive: () => void
}) {
  const { archived, manager, canChangeStatus } = cardState

  return (
    <>
      {manager && !archived && (
        <AssignmentControl
          key={task.revision}
          context={context}
          currentId={task.assigneeUserId}
          locked={locked}
          onAssign={assigneeUserId => void onApplyUpdate({ assigneeUserId }, 'Поручение отправлено на принятие')}
        />
      )}
      {canChangeStatus && (
        <Button className="rb-button rb-secondary" variant="secondary" type="button" disabled={locked} onClick={onOpenEdit}>
          Редактировать
        </Button>
      )}
      {canChangeStatus && (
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
    </>
  )
}
