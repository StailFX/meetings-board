import { memo, useEffect, useRef, useState } from 'react'
import { isIsoDate, todayIsoDate, trackerText } from '../domain/sections'
import type { Task, TaskPatch } from '../domain/types'
import { selectCopiedTaskId, setCopiedTaskId, useBoardDispatch, useBoardSelector } from '../store'
import { StatusBadge, type BadgeTone } from '../styles/badges.styles'
import { CardHead, CompactTaskSummary, TaskCardSurface } from '../styles/card.styles'
import { QuoteBlock } from '../styles/detail.styles'
import { BoardLink, DueDate } from '../styles/links'
import { statusLabels, taskAccess } from './permissions'
import { ArchiveTaskDialog, RejectTaskDialog } from './RejectArchiveDialogs'
import { TaskCardActions } from './TaskCardActions'
import { TaskDetailExtras, TaskDetailMeta } from './TaskDetailView'
import { TaskEditForm } from './TaskEditForm'
import type { BoardContext, TaskUpdateHandler } from './types'

export const TaskCard = memo(function TaskCard({
  task, context, effectiveDate: providedEffectiveDate, detail, locked, trackerCopyEnabled = true, onUpdate, onTaskUpdate,
}: {
  task: Task
  context: BoardContext
  effectiveDate?: string
  detail: boolean
  locked: boolean
  trackerCopyEnabled?: boolean
  onUpdate?: (patch: TaskPatch, message: string) => Promise<boolean> | boolean | void
  onTaskUpdate?: TaskUpdateHandler
}) {
  const dispatch = useBoardDispatch()
  const copied = useBoardSelector(state => selectCopiedTaskId(state) === task.id)
  const [manualCopy, setManualCopy] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [archiveConfirm, setArchiveConfirm] = useState(false)
  const copyTimer = useRef<number>()

  useEffect(() => () => window.clearTimeout(copyTimer.current), [])

  const applyUpdate = async (patch: TaskPatch, message: string): Promise<boolean> =>
    (onTaskUpdate ? await onTaskUpdate(task, patch, message) : await onUpdate?.(patch, message)) !== false

  const { manager, canRespond, canChangeStatus, targets } = taskAccess(task, context)
  const showEdit = detail && editing && canChangeStatus
  const pending = task.assignmentState === 'pending'
  const rejected = task.assignmentState === 'rejected'
  const archived = Boolean(task.archived)
  const canDrag = !detail && targets.length > 0 && !locked
  const statusLabel = archived ? 'В архиве' : pending ? 'Ожидает принятия' : rejected ? 'Назначение отклонено' : statusLabels[task.status]
  const effectiveDate = providedEffectiveDate ?? (isIsoDate(context.asOfDate) ? context.asOfDate : todayIsoDate())
  const overdue = !archived && !pending && !rejected && task.status !== 'done' && isIsoDate(task.dueDate) && task.dueDate < effectiveDate
  const badgeTone: BadgeTone = pending ? 'pending' : rejected ? 'rejected' : task.status

  async function copyForTracker() {
    if (manualCopy) { setManualCopy(false); return }
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(trackerText(task))
      setManualCopy(false)
      dispatch(setCopiedTaskId(task.id))
      window.clearTimeout(copyTimer.current)
      copyTimer.current = window.setTimeout(() => dispatch(setCopiedTaskId(null)), 2000)
    } catch {
      dispatch(setCopiedTaskId(null))
      setManualCopy(true)
    }
  }

  return (
    <TaskCardSurface
      className={`rb-card${detail ? ' rb-card-detail' : ''}${pending ? ' rb-card-pending' : ''}${rejected ? ' rb-card-rejected' : ''}`}
      $detail={detail}
      $pending={pending}
      $rejected={rejected}
      draggable={canDrag || undefined}
      onDragStart={canDrag ? event => {
        event.dataTransfer.setData('text/plain', task.id)
        event.dataTransfer.effectAllowed = 'move'
      } : undefined}
    >
      <CardHead className="rb-card-head">
        <h3>
          {detail ? task.title : (
            <BoardLink path={`/board/tasks/${encodeURIComponent(task.id)}`} navigation={context}>{task.title}</BoardLink>
          )}
        </h3>
        {(rejected || archived || (detail && !targets.length && !showEdit)) && (
          <StatusBadge className={`rb-badge rb-badge-${badgeTone}`} $tone={badgeTone}>{statusLabel}</StatusBadge>
        )}
      </CardHead>
      {showEdit && task.quote && <QuoteBlock className="rb-quote">«{task.quote}»</QuoteBlock>}
      {showEdit && (
        <TaskEditForm
          task={task}
          effectiveDate={effectiveDate}
          locked={locked}
          onSave={patch => applyUpdate(patch, 'Изменения сохранены')}
          onCancel={() => setEditing(false)}
        />
      )}
      {!detail && (
        <CompactTaskSummary className="rb-summary">
          <div><span>{task.meetingTitle ?? task.meetingId}</span>{' · '}<span>{task.assignee || 'Не назначен'}</span></div>
          <div className="rb-due"><DueDate value={task.dueDate} overdue={overdue} /></div>
        </CompactTaskSummary>
      )}
      {detail && !showEdit && <TaskDetailMeta task={task} overdue={overdue} />}
      {!showEdit && (
        <TaskCardActions
          task={task}
          context={context}
          detail={detail}
          locked={locked}
          copied={copied}
          trackerCopyEnabled={trackerCopyEnabled}
          manager={manager}
          canRespond={canRespond}
          canChangeStatus={canChangeStatus}
          targets={targets}
          onApplyUpdate={applyUpdate}
          onOpenReject={() => setRejectOpen(true)}
          onOpenEdit={() => setEditing(true)}
          onOpenArchive={() => setArchiveConfirm(true)}
          onCopyForTracker={() => void copyForTracker()}
        />
      )}
      {detail && <TaskDetailExtras task={task} showManualCopy={!showEdit && trackerCopyEnabled && manualCopy} />}
      {rejectOpen && (
        <RejectTaskDialog
          locked={locked}
          onClose={() => setRejectOpen(false)}
          onReject={reason => applyUpdate({ assignmentState: 'rejected', ...(reason ? { rejectionReason: reason } : {}) }, 'Назначение отклонено')}
        />
      )}
      {archiveConfirm && (
        <ArchiveTaskDialog
          title={task.title}
          locked={locked}
          onClose={() => setArchiveConfirm(false)}
          onConfirm={() => void applyUpdate({ archived: true }, 'Поручение перенесено в архив')}
        />
      )}
    </TaskCardSurface>
  )
})
