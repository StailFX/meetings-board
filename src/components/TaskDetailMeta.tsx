import { initialFor } from '../model/permissions'
import type { Task } from '../model/types'
import { isSafeExternalUrl } from '../model/urlHelpers'
import { AssigneeRow, AvatarChip } from '../styles/avatar.styles'
import { ExternalBadge } from '../styles/badges.styles'
import { NotePreview, QuoteBlock, ReasonBox, TaskMeta } from '../styles/detail.styles'
import { MutedSpan } from '../styles/layout.styles'
import { DueDate } from './BoardLink'

export function TaskDetailMeta({
  task,
  overdue,
}: {
  task: Task
  overdue: boolean
}) {
  const safeExtUrl =
    task.externalRef?.url && isSafeExternalUrl(task.externalRef.url)
      ? task.externalRef.url.trim()
      : undefined

  return (
    <>
      {task.rejectionReason && (
        <ReasonBox role="note">
          <strong>Причина отклонения:</strong> {task.rejectionReason}
        </ReasonBox>
      )}
      {task.notes && <NotePreview>{task.notes}</NotePreview>}
      {task.quote && <QuoteBlock className="rb-quote">«{task.quote}»</QuoteBlock>}
      <TaskMeta className="rb-task-meta">
        <dt>Встреча</dt>
        <dd>{task.meetingTitle ?? task.meetingId}</dd>
        <dt>Исполнитель</dt>
        <dd>
          {task.assignee ? (
            <AssigneeRow className="rb-assignee">
              <AvatarChip className="rb-avatar" aria-hidden="true">
                {initialFor(task.assignee)}
              </AvatarChip>
              <span>{task.assignee}</span>
            </AssigneeRow>
          ) : (
            <MutedSpan className="rb-muted">Не назначен</MutedSpan>
          )}
        </dd>
        {task.proposedBy && (
          <>
            <dt>Предложил</dt>
            <dd>
              <AssigneeRow className="rb-assignee">
                <AvatarChip className="rb-avatar rb-avatar-subtle" $variant="subtle" aria-hidden="true">
                  {initialFor(task.proposedBy)}
                </AvatarChip>
                <span>{task.proposedBy}</span>
              </AssigneeRow>
            </dd>
          </>
        )}
        <dt>Срок</dt>
        <dd>
          <DueDate value={task.dueDate} overdue={overdue} />
        </dd>
        {(task.externalRef?.key || safeExtUrl) && (
          <>
            <dt>Трекер</dt>
            <dd>
              {safeExtUrl ? (
                <ExternalBadge href={safeExtUrl} target="_blank" rel="noreferrer">
                  {task.externalRef?.key || 'Открыть в трекере'} ↗
                </ExternalBadge>
              ) : (
                <span>{task.externalRef?.key}</span>
              )}
            </dd>
          </>
        )}
      </TaskMeta>
    </>
  )
}
