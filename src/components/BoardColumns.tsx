import { useState, type ReactElement } from 'react'
import { useBoardFilters } from '../hooks/useBoardFilters'
import type { BoardContext } from '../model/boardTypes'
import { taskAccess } from '../model/permissions'
import { columns } from '../model/sections'
import type { Task, TaskStatus } from '../model/types'
import { ColumnsGrid } from '../styles/columns.styles'
import { EmptyPanel, Panel } from '../styles/panels.styles'
import { ArchivedDeck, PendingQueueDeck, RejectedQueueDeck } from './BoardDecks'
import { BoardFilters } from './BoardFilters'
import { KanbanLane } from './KanbanLane'

export function BoardColumns({
  tasks,
  context,
  effectiveDate,
  draggingTaskId = null,
  renderCard,
  onDropTask,
}: {
  tasks: readonly Task[]
  context: BoardContext
  effectiveDate: string
  draggingTaskId?: string | null
  renderCard: (task: Task) => ReactElement
  onDropTask: (taskId: string, targetStatus: TaskStatus) => void
}) {
  const [dragLane, setDragLane] = useState<TaskStatus | null>(null)
  const draggingTask = draggingTaskId ? tasks.find(t => t.id === draggingTaskId) : undefined
  const allowedTargets = draggingTask ? taskAccess(draggingTask, context).targets : null
  const {
    meeting, setMeeting, selectedAssignee, setAssignee, search, setSearch,
    quickFilter, setQuickFilter, sortBy, toggleSort, resetAll,
    meetings, assignees, archivedCount, visible, sections, fullBoard, hasAnyFilter,
  } = useBoardFilters(tasks, context, effectiveDate)

  if (!tasks.length) {
    return <Panel as="p" className="rb-panel">Опубликованных поручений пока нет.</Panel>
  }

  const pendingCards = fullBoard ? sections.pending : sections.pending.slice(0, 5)
  const rejectedCards = fullBoard ? sections.rejected : sections.rejected.slice(0, 2)

  return (
    <>
      <BoardFilters
        search={search}
        onSearchChange={setSearch}
        meeting={meeting}
        meetings={meetings}
        onMeetingChange={setMeeting}
        selectedAssignee={selectedAssignee}
        assignees={assignees}
        onAssigneeChange={setAssignee}
        quickFilter={quickFilter}
        onQuickFilterChange={setQuickFilter}
        archivedCount={archivedCount}
        sortBy={sortBy}
        onToggleSort={toggleSort}
        hasAnyFilter={hasAnyFilter}
        onReset={resetAll}
        visibleCount={visible.length}
      />
      {!visible.length ? (
        <EmptyPanel className="rb-panel rb-empty"><p>Поручений с такими фильтрами нет.</p></EmptyPanel>
      ) : quickFilter === 'archived' ? (
        <ArchivedDeck tasks={sections.archived} renderCard={renderCard} />
      ) : (
        <>
          <PendingQueueDeck totalCount={sections.pending.length} visibleTasks={pendingCards} renderCard={renderCard} />
          <ColumnsGrid className="rb-columns">
            {columns.map(({ status, label }) => (
              <KanbanLane
                key={status}
                status={status}
                label={label}
                tasks={sections[status]}
                visibleTasks={fullBoard ? sections[status] : sections[status].slice(0, 4)}
                dragOver={dragLane === status}
                canDrop={!allowedTargets || allowedTargets.includes(status)}
                onDragEnterLane={lane => { if (dragLane !== lane) setDragLane(lane) }}
                onDragLeaveLane={lane => setDragLane(cur => (cur === lane ? null : cur))}
                onDropTask={onDropTask}
                renderCard={renderCard}
              />
            ))}
          </ColumnsGrid>
          {sections.rejected.length > 0 && (
            <RejectedQueueDeck totalCount={sections.rejected.length} visibleTasks={rejectedCards} renderCard={renderCard} />
          )}
        </>
      )}
    </>
  )
}
