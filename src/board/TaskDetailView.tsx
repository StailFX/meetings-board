import { TextArea } from '@replica/ui'
import { trackerText } from '../domain/sections'
import type { Task } from '../domain/types'
import { AssigneeRow, AvatarChip, ExternalBadge } from '../styles/badges.styles'
import {
  ActivityList,
  ActivitySection,
  NotePreview,
  QuoteBlock,
  ReasonBox,
  TaskMeta,
  TrackerFallback,
  TrackerFallbackTitle,
} from '../styles/detail.styles'
import { MutedSpan } from '../styles/layout.styles'
import { DueDate } from '../styles/links'
import { describeActivity, formatActivityTime, initialFor } from './permissions'
import { isSafeExternalUrl } from './urlHelpers'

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

export function TaskDetailExtras({
  task,
  showManualCopy,
}: {
  task: Task
  showManualCopy: boolean
}) {
  return (
    <>
      {showManualCopy && (
        <TrackerFallback className="rb-tracker-fallback">
          <TrackerFallbackTitle className="rb-tracker-fallback-title">
            Скопируйте текст для трекера вручную
          </TrackerFallbackTitle>
          <TextArea
            className="rb-tracker-text"
            readOnly
            minRows={5}
            value={trackerText(task)}
            aria-label="Текст для трекера"
            onFocus={event => event.currentTarget.select()}
          />
        </TrackerFallback>
      )}
      {task.activity && task.activity.length > 0 && (
        <ActivitySection aria-label="История изменений">
          <h4>История изменений</h4>
          <ActivityList>
            {[...task.activity].reverse().map((item, idx) => (
              <li key={`${item.at}-${idx}`}>
                <span>
                  <strong>{item.actor}</strong> · {describeActivity(item)}
                </span>
                <time dateTime={item.at}>{formatActivityTime(item.at)}</time>
              </li>
            ))}
          </ActivityList>
        </ActivitySection>
      )}
    </>
  )
}
