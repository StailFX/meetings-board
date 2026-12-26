import { memo, useState, type DragEvent } from 'react'
import { useTrackerCopy } from '../hooks/useTrackerCopy'
import type { BoardContext, TaskUpdateHandler } from '../model/boardTypes'
import { getTaskCardState } from '../model/permissions'
import type { Task, TaskPatch } from '../model/types'
import { StatusBadge } from '../styles/badges.styles'
import { CardHead, TaskCardSurface } from '../styles/card.styles'
import { CompactTaskSummary } from '../styles/cardActions.styles'
import { QuoteBlock } from '../styles/detail.styles'
import { BoardLink, DueDate } from './BoardLink'
import { ArchiveTaskDialog, RejectTaskDialog } from './RejectArchiveDialogs'
import { TaskCardActions } from './TaskCardActions'
import { TaskDetailMeta } from './TaskDetailMeta'
import { TaskDetailExtras } from './TaskDetailView'
import { TaskEditForm } from './TaskEditForm'

type TaskCardProps = {
  task: Task
  context: BoardContext
  effectiveDate?: string
  detail: boolean
  locked: boolean
  trackerCopyEnabled?: boolean
  onUpdate?: (patch: TaskPatch, message: string, expectedRevision?: number) => Promise<boolean> | boolean | void
  onTaskUpdate?: TaskUpdateHandler
  onDragTaskChange?: (taskId: string | null) => void
}

export const TaskCard = memo(function TaskCard({
  task, context, effectiveDate: providedEffectiveDate, detail, locked, trackerCopyEnabled = true, onUpdate, onTaskUpdate, onDragTaskChange,
}: TaskCardProps) {
  const { copied, manualCopy, copyForTracker } = useTrackerCopy(task)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [archiveConfirm, setArchiveConfirm] = useState(false)

  const applyUpdate = async (patch: TaskPatch, message: string, expectedRevision?: number): Promise<boolean> =>
    (onTaskUpdate ? await onTaskUpdate(task, patch, message, expectedRevision) : await onUpdate?.(patch, message, expectedRevision)) !== false
  const state = getTaskCardState(task, context, detail, locked, providedEffectiveDate)
  const showEdit = detail && editing && state.canChangeStatus
  const dragHandlers = state.canDrag ? {
    draggable: true,
    onDragStart: (e: DragEvent) => { e.dataTransfer.setData('text/plain', task.id); e.dataTransfer.effectAllowed = 'move'; onDragTaskChange?.(task.id) },
    onDragEnd: () => onDragTaskChange?.(null),
  } : {}

  return (
    <TaskCardSurface
      className={`rb-card${detail ? ' rb-card-detail' : ''}${state.pending ? ' rb-card-pending' : ''}${state.rejected ? ' rb-card-rejected' : ''}`}
      $detail={detail} $pending={state.pending} $rejected={state.rejected} {...dragHandlers}
    >
      <CardHead className="rb-card-head">
        <h3>
          {detail ? task.title : <BoardLink path={`/board/tasks/${encodeURIComponent(task.id)}`} navigation={context}>{task.title}</BoardLink>}
        </h3>
        {(state.rejected || state.archived || (detail && !state.targets.length && !showEdit)) && (
          <StatusBadge className={`rb-badge rb-badge-${state.badgeTone}`} $tone={state.badgeTone}>{state.statusLabel}</StatusBadge>
        )}
      </CardHead>
      {showEdit && task.quote && <QuoteBlock className="rb-quote">«{task.quote}»</QuoteBlock>}
      {showEdit && (
        <TaskEditForm
          task={task} effectiveDate={state.effectiveDate} locked={locked}
          onSave={(patch, rev) => applyUpdate(patch, 'Изменения сохранены', rev)} onCancel={() => setEditing(false)}
        />
      )}
      {!detail && (
        <CompactTaskSummary className="rb-summary">
          <div><span>{task.meetingTitle ?? task.meetingId}</span>{' · '}<span>{task.assignee || 'Не назначен'}</span></div>
          <div className="rb-due"><DueDate value={task.dueDate} overdue={state.overdue} /></div>
        </CompactTaskSummary>
      )}
      {detail && !showEdit && <TaskDetailMeta task={task} overdue={state.overdue} />}
      {!showEdit && (
        <TaskCardActions
          task={task} context={context} detail={detail} locked={locked}
          copied={copied} trackerCopyEnabled={trackerCopyEnabled} cardState={state}
          onApplyUpdate={applyUpdate} onOpenReject={() => setRejectOpen(true)} onOpenEdit={() => setEditing(true)}
          onOpenArchive={() => setArchiveConfirm(true)} onCopyForTracker={() => void copyForTracker()}
        />
      )}
      {detail && <TaskDetailExtras task={task} showManualCopy={!showEdit && trackerCopyEnabled && manualCopy} />}
      {rejectOpen && (
        <RejectTaskDialog
          locked={locked} onClose={() => setRejectOpen(false)}
          onReject={reason => applyUpdate({ assignmentState: 'rejected', ...(reason ? { rejectionReason: reason } : {}) }, 'Назначение отклонено')}
        />
      )}
      {archiveConfirm && (
        <ArchiveTaskDialog
          title={task.title} locked={locked} onClose={() => setArchiveConfirm(false)}
          onConfirm={() => void applyUpdate({ archived: true }, 'Поручение перенесено в архив')}
        />
      )}
    </TaskCardSurface>
  )
})
