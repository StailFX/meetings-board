import type { ReactElement } from 'react'
import type { Task, TaskStatus } from '../domain/types'
import { CountBadge, LaneDot, SectionTitle } from '../styles/badges.styles'
import { ColumnEmpty, LaneColumn } from '../styles/columns.styles'

export function KanbanLane({
  status,
  label,
  tasks,
  visibleTasks,
  dragOver,
  onDragEnterLane,
  onDragLeaveLane,
  onDropTask,
  renderCard,
}: {
  status: TaskStatus
  label: string
  tasks: readonly Task[]
  visibleTasks: readonly Task[]
  dragOver: boolean
  onDragEnterLane: (status: TaskStatus) => void
  onDragLeaveLane: (status: TaskStatus) => void
  onDropTask: (taskId: string, status: TaskStatus) => void
  renderCard: (task: Task) => ReactElement
}) {
  return (
    <LaneColumn
      className={`rb-column rb-column-${status}`}
      data-status={status}
      aria-label={label}
      $dragOver={dragOver}
      onDragOver={event => {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
        onDragEnterLane(status)
      }}
      onDragLeave={event => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          onDragLeaveLane(status)
        }
      }}
      onDrop={event => {
        event.preventDefault()
        onDragLeaveLane(status)
        const droppedId = event.dataTransfer.getData('text/plain')
        if (droppedId) onDropTask(droppedId, status)
      }}
    >
      <SectionTitle className="rb-section-title">
        <LaneDot className={`rb-lane-dot rb-lane-dot-${status}`} $tone={status} aria-hidden="true" />
        <span>{label}</span>
        <CountBadge className="rb-count">{tasks.length}</CountBadge>
      </SectionTitle>
      {tasks.length ? (
        visibleTasks.map(renderCard)
      ) : (
        <ColumnEmpty className="rb-muted rb-column-empty">Нет поручений</ColumnEmpty>
      )}
    </LaneColumn>
  )
}
