import { startTransition, useEffect, useMemo, useRef, useState } from 'react'
import type { BoardContext, QuickFilter, SortOrder } from '../model/boardTypes'
import { boardSections, samePersonName, uniqueAssignees } from '../model/sections'
import { filterAndSortTasks } from '../model/taskFilters'
import type { Task } from '../model/types'
import {
  resetFilters,
  selectAssigneeFilter,
  selectMeetingFilter,
  setAssigneeFilter,
  setMeetingFilter,
  useBoardDispatch,
  useBoardSelector,
} from '../store'

export function useBoardFilters(tasks: readonly Task[], context: BoardContext, effectiveDate: string) {
  const dispatch = useBoardDispatch()
  const meeting = useBoardSelector(selectMeetingFilter)
  const assignee = useBoardSelector(selectAssigneeFilter)
  const [search, setSearch] = useState('')
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all')
  const [sortBy, setSortBy] = useState<SortOrder>('default')
  const teamId = context.auth?.team?.id
  const prevTeamRef = useRef(teamId)

  useEffect(() => {
    if (prevTeamRef.current === teamId) return
    prevTeamRef.current = teamId
    dispatch(resetFilters())
    setSearch('')
    setQuickFilter('all')
    setSortBy('default')
  }, [dispatch, teamId])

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

  return {
    meeting, setMeeting: (value: string) => dispatch(setMeetingFilter(value)),
    selectedAssignee, setAssignee: (value: string) => dispatch(setAssigneeFilter(value)),
    search, setSearch, quickFilter, setQuickFilter, sortBy,
    toggleSort: () => setSortBy(cur => (cur === 'default' ? 'due_asc' : cur === 'due_asc' ? 'due_desc' : 'default')),
    resetAll: () => { dispatch(resetFilters()); setSearch(''); setQuickFilter('all'); setSortBy('default') },
    meetings, assignees, archivedCount, visible, sections, fullBoard, hasAnyFilter,
  }
}
