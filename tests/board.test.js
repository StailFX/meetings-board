const { applyTaskUpdate, boardSections, sourcePath } = require('../src/board.ts')
const { tasks } = require('../fixtures/team_board_sample.json')

const pending = { ...tasks[0], assignmentState: 'pending' }
const accept = {
  taskId: 't1',
  expectedRevision: 1,
  requestId: 'accept-t1',
  patch: { assignmentState: 'accepted' },
}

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
  expect(sourcePath(updated.source)).toBe('/sources/m2/segments/t2-s')
})

test('tasks saved before assignment confirmation was added still appear on the board', () => {
  const { assignmentState, ...legacyTask } = tasks[0]
  expect(boardSections([legacyTask]).todo.map(task => task.id)).toEqual(['t1'])
})
