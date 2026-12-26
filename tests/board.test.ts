import { type Task, type TaskCommand, applyTaskUpdate, boardSections, isIsoDate, sourcePath, trackerText } from '../src/board'
import { filterAndSortTasks } from '../src/model/taskFilters'
import { tasks } from './tasks'

const pending: Task = { ...tasks[0], assignmentState: 'pending' }
const accept: TaskCommand = {
  taskId: 't1',
  expectedRevision: 1,
  requestId: 'accept-t1',
  patch: { assignmentState: 'accepted' },
}

test('tracker export preserves the canonical source route', () => {
  expect(trackerText(tasks[0])).toContain('Источник: /sources/m1/segments/t1-s')
})

test('tracker export encodes source identifiers and supports tasks without evidence', () => {
  expect(trackerText({ ...tasks[0], source: { meetingId: 'm/1', segmentId: 's 1' } }))
    .toContain('Источник: /sources/m%2F1/segments/s%201')
  expect(trackerText({ ...tasks[0], source: null })).not.toContain('Источник:')
})

test('accepting an assignment places the same task in the todo column', () => {
  expect(boardSections([pending]).pending.map(task => task.id)).toEqual(['t1'])

  const updated = applyTaskUpdate(pending, accept, 'Анна')

  expect(updated).toMatchObject({ id: 't1', assignee: 'Анна', revision: 2, assignmentState: 'accepted' })
  expect(boardSections([updated]).pending).toEqual([])
  expect(boardSections([updated]).todo.map(task => task.id)).toEqual(['t1'])
})

test('a participant cannot accept an assignment intended for someone else', () => {
  expect(() => applyTaskUpdate(pending, accept, 'Олег')).toThrow('Только назначенный исполнитель')
})

test('assignee matching is case-insensitive when updating tasks', () => {
  const upperAssignee = { ...pending, assignee: 'АННА' }
  const updated = applyTaskUpdate(upperAssignee, accept, 'Анна')
  expect(updated).toMatchObject({ id: 't1', assignmentState: 'accepted', revision: 2 })
})

test('a stale action cannot overwrite the latest revision', () => {
  expect(() => applyTaskUpdate({ ...pending, revision: 2 }, accept, 'Анна')).toThrow('Поручение уже изменилось')
})

test('declining an assignment keeps it outside the active columns', () => {
  const updated = applyTaskUpdate(pending, { ...accept, patch: { assignmentState: 'rejected' } }, 'Анна')

  expect(boardSections([updated]).rejected.map(task => task.id)).toEqual(['t1'])
  expect(boardSections([updated]).todo).toEqual([])
})

test('completing an accepted assignment keeps the task and source IDs', () => {
  const updated = applyTaskUpdate(tasks[1], {
    taskId: 't2', expectedRevision: 1, requestId: 'finish-t2', patch: { status: 'done' },
  }, 'Олег')

  expect(boardSections([updated]).done.map(task => task.id)).toEqual(['t2'])
  if (!updated.source) throw new Error('Missing source')
  expect(sourcePath(updated.source)).toBe('/sources/m2/segments/t2-s')
})

test('tasks saved before assignment confirmation was added still appear on the board', () => {
  const { assignmentState, ...legacyTask } = tasks[0]
  expect(boardSections([legacyTask]).todo.map(task => task.id)).toEqual(['t1'])
})

test('sourcePath appends encoded revision only when sourceRevisionId is non-empty', () => {
  expect(sourcePath({ meetingId: 'm1', segmentId: 's1' })).toBe('/sources/m1/segments/s1')
  expect(sourcePath({ meetingId: 'm1', segmentId: 's1', sourceRevisionId: null })).toBe('/sources/m1/segments/s1')
  expect(sourcePath({ meetingId: 'm1', segmentId: 's1', sourceRevisionId: '   ' })).toBe('/sources/m1/segments/s1')
  expect(sourcePath({ meetingId: 'm1', segmentId: 's1', sourceRevisionId: 'rev/2 1' }))
    .toBe('/sources/m1/segments/s1?revisionId=rev%2F2%201')
})

test('trackerText includes sourceRevisionId in the canonical source route', () => {
  expect(trackerText({
    ...tasks[0],
    source: { meetingId: 'm1', segmentId: 't1-s', sourceRevisionId: 'r2' },
  })).toContain('Источник: /sources/m1/segments/t1-s?revisionId=r2')
})

test('isIsoDate accepts valid calendar dates and rejects empty or malformed values', () => {
  expect(isIsoDate('2026-12-12')).toBe(true)
  expect(isIsoDate('2024-02-29')).toBe(true)

  for (const invalid of [undefined, null, '', '   ', '2026-1-5', '2026/12/12', '2026-12-12T00:00:00Z', 'invalid', '2026-02-30', '2025-02-29', '2026-13-01', '2026-00-10']) {
    expect(isIsoDate(invalid)).toBe(false)
  }
})

test.each([
  { archived: true },
  { assignmentState: 'pending' as const },
  { assignmentState: 'rejected' as const },
  { status: 'done' as const },
])('blocks illegal moves for %j', state => {
  const task = { ...tasks[0], ...state }
  expect(() => applyTaskUpdate(task, {
    ...accept, patch: { status: task.status === 'done' ? 'todo' : 'done' },
  }, 'Анна')).toThrow(/переход недоступен/)
})

test('direct completion increments the revision once', () => {
  expect(applyTaskUpdate(tasks[0], { ...accept, patch: { status: 'done' } }, 'Анна'))
    .toMatchObject({ status: 'done', revision: 2 })
})

test('filterAndSortTasks always places undated tasks last in both due_asc and due_desc', () => {
  const dated1 = { ...tasks[0], id: 'd1', dueDate: '2026-12-05' }
  const dated2 = { ...tasks[0], id: 'd2', dueDate: '2026-12-20' }
  const undated = { ...tasks[0], id: 'u1', dueDate: null }
  const base = { quickFilter: 'all' as const, meeting: '', assignee: '', search: '', effectiveDate: '2026-12-10' }
  expect(filterAndSortTasks([undated, dated2, dated1], { ...base, sortBy: 'due_asc' }).map(t => t.id)).toEqual(['d1', 'd2', 'u1'])
  expect(filterAndSortTasks([undated, dated1, dated2], { ...base, sortBy: 'due_desc' }).map(t => t.id)).toEqual(['d2', 'd1', 'u1'])
})
