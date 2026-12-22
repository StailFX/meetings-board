import { startTransition, useEffect, useMemo, useState, type ReactElement } from 'react'
import { boardSections, columns, samePersonName, uniqueAssignees } from '../domain/sections'
import type { Task, TaskStatus } from '../domain/types'
import {
  resetFilters,
  selectAssigneeFilter,
  selectMeetingFilter,
  setAssigneeFilter,
  setMeetingFilter,
  useBoardDispatch,
  useBoardSelector,
} from '../store'
import { CountBadge, LaneDot, SectionTitle } from '../styles/badges.styles'
import { ColumnsGrid, PendingCardsGrid, PendingDeck, RejectedDeck } from '../styles/columns.styles'
import { EmptyPanel, MutedText, Panel } from '../styles/layout.styles'
import { BoardIcon } from '../styles/links'
import { BoardFilters } from './BoardFilters'
import { KanbanLane } from './KanbanLane'
import { filterAndSortTasks } from './taskFilters'
import type { BoardContext, QuickFilter, SortOrder } from './types'

export function BoardColumns({
  tasks,
  context,
  effectiveDate,
  renderCard,
  onDropTask,
}: {
  tasks: readonly Task[]
  context: BoardContext
  effectiveDate: string
  renderCard: (task: Task) => ReactElement
  onDropTask: (taskId: string, targetStatus: TaskStatus) => void
}) {
  const dispatch = useBoardDispatch()
  const meeting = useBoardSelector(selectMeetingFilter)
  const assignee = useBoardSelector(selectAssigneeFilter)
  const [search, setSearch] = useState('')
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all')
  const [sortBy, setSortBy] = useState<SortOrder>('default')
  const [dragLane, setDragLane] = useState<TaskStatus | null>(null)

  const meetings = new Map(tasks.map(task => [task.meetingId, task.meetingTitle ?? task.meetingId]))
  const assignees = uniqueAssignees(tasks)
  const selectedAssignee = assignee
    ? (assignees.find(name => samePersonName(name, assignee)) ?? assignee)
    : ''
  const archivedCount = tasks.filter(t => t.archived).length
  const authUserId = context.auth?.user?.id
  const contextActor = context.actor

  const visible = useMemo(
    () => filterAndSortTasks(tasks, {
      quickFilter, meeting, assignee, search, sortBy, effectiveDate, authUserId, contextActor,
    }),
    [tasks, quickFilter, meeting, assignee, search, sortBy, effectiveDate, authUserId, contextActor],
  )

  const sections = boardSections(visible)
  const [fullBoard, setFullBoard] = useState(() => visible.length <= 16)
  const hasAnyFilter = Boolean(meeting || assignee || search.trim() || quickFilter !== 'all' || sortBy !== 'default')

  useEffect(() => {
    if (!fullBoard) startTransition(() => setFullBoard(true))
  }, [fullBoard])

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
        onMeetingChange={value => dispatch(setMeetingFilter(value))}
        selectedAssignee={selectedAssignee}
        assignees={assignees}
        onAssigneeChange={value => dispatch(setAssigneeFilter(value))}
        quickFilter={quickFilter}
        onQuickFilterChange={setQuickFilter}
        archivedCount={archivedCount}
        sortBy={sortBy}
        onToggleSort={() => setSortBy(cur => (cur === 'default' ? 'due_asc' : cur === 'due_asc' ? 'due_desc' : 'default'))}
        hasAnyFilter={hasAnyFilter}
        onReset={() => { dispatch(resetFilters()); setSearch(''); setQuickFilter('all'); setSortBy('default') }}
        visibleCount={visible.length}
      />
      {!visible.length ? (
        <EmptyPanel className="rb-panel rb-empty"><p>Поручений с такими фильтрами нет.</p></EmptyPanel>
      ) : quickFilter === 'archived' ? (
        <PendingDeck className="rb-panel" aria-label="Архив поручений">
          <SectionTitle className="rb-section-title">
            <span>Архив</span>
            <CountBadge className="rb-count">{sections.archived.length}</CountBadge>
          </SectionTitle>
          <PendingCardsGrid className="rb-pending-cards">{sections.archived.map(renderCard)}</PendingCardsGrid>
        </PendingDeck>
      ) : (
        <>
          <PendingDeck className="rb-panel rb-pending" aria-label="Ожидают ответа">
            <SectionTitle className="rb-section-title">
              <span className="rb-inbox"><BoardIcon name="inbox" /></span>
              <span>Ожидают ответа</span>
              <CountBadge className="rb-count">{sections.pending.length}</CountBadge>
            </SectionTitle>
            {sections.pending.length ? (
              <PendingCardsGrid className="rb-pending-cards">{pendingCards.map(renderCard)}</PendingCardsGrid>
            ) : (
              <MutedText className="rb-muted">Сейчас нет запросов на подтверждение.</MutedText>
            )}
          </PendingDeck>
          <ColumnsGrid className="rb-columns">
            {columns.map(({ status, label }) => (
              <KanbanLane
                key={status}
                status={status}
                label={label}
                tasks={sections[status]}
                visibleTasks={fullBoard ? sections[status] : sections[status].slice(0, 4)}
                dragOver={dragLane === status}
                onDragEnterLane={lane => { if (dragLane !== lane) setDragLane(lane) }}
                onDragLeaveLane={lane => setDragLane(cur => (cur === lane ? null : cur))}
                onDropTask={onDropTask}
                renderCard={renderCard}
              />
            ))}
          </ColumnsGrid>
          {sections.rejected.length > 0 && (
            <RejectedDeck className="rb-panel rb-rejected" aria-label="Отклонённые назначения">
              <SectionTitle className="rb-section-title">
                <LaneDot className="rb-lane-dot rb-lane-dot-rejected" $tone="rejected" aria-hidden="true" />
                <span>Отклонённые назначения</span>
                <CountBadge className="rb-count">{sections.rejected.length}</CountBadge>
              </SectionTitle>
              <PendingCardsGrid className="rb-pending-cards">{rejectedCards.map(renderCard)}</PendingCardsGrid>
            </RejectedDeck>
          )}
        </>
      )}
    </>
  )
}
