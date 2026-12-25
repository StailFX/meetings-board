import type { TaskCommand } from '../src/board'
import { IDBFactory } from 'fake-indexeddb'

const accept: TaskCommand = {
  taskId: 't1', expectedRevision: 1, requestId: 'accept-t1', patch: { assignmentState: 'accepted' },
}

let demoBoard: typeof import('../src/demoBoard').demoBoard

beforeEach(async () => {
  global.indexedDB = new IDBFactory()
  jest.resetModules()
  demoBoard = (await import('../src/demoBoard')).demoBoard
})

const channelDescriptor = Object.getOwnPropertyDescriptor(global, 'BroadcastChannel')
beforeAll(() => {
  Object.defineProperty(global, 'BroadcastChannel', { configurable: true, value: undefined })
})
afterAll(() => {
  Reflect.deleteProperty(global, 'indexedDB')
  if (channelDescriptor) Object.defineProperty(global, 'BroadcastChannel', channelDescriptor)
  else Reflect.deleteProperty(global, 'BroadcastChannel')
})

test('concurrent retries return the same revision and update the task once', async () => {
  const first = demoBoard('Анна')
  const second = demoBoard('Анна')
  await expect(Promise.all([first.updateTask(accept), second.updateTask(accept)]))
    .resolves.toEqual([{ revision: 2 }, { revision: 2 }])
  await expect(first.getTask('t1')).resolves.toMatchObject({ revision: 2, assignmentState: 'accepted' })
})

test('a retry after reopening the adapter returns the original revision after later changes', async () => {
  const first = demoBoard('Анна')
  await first.updateTask(accept)
  await first.updateTask({ taskId: 't1', expectedRevision: 2, requestId: 'start-t1', patch: { status: 'in_progress' } })

  jest.resetModules()
  const reopened = (await import('../src/demoBoard')).demoBoard('Анна')
  await expect(reopened.updateTask(accept)).resolves.toEqual({ revision: 2 })
  await expect(reopened.getTask('t1')).resolves.toMatchObject({ revision: 3, status: 'in_progress' })
})

test('reusing a request ID for a different action conflicts without changing the task', async () => {
  const board = demoBoard('Анна')
  await board.updateTask(accept)
  await expect(board.updateTask({ ...accept, expectedRevision: 2, patch: { status: 'in_progress' } }))
    .rejects.toThrow('Идентификатор запроса уже использован для другой команды')
  await expect(board.getTask('t1')).resolves.toMatchObject({ revision: 2, status: 'todo' })
})

test('another actor cannot replay a successful command', async () => {
  await demoBoard('Анна').updateTask(accept)
  await expect(demoBoard('Олег').updateTask(accept)).rejects.toThrow()
})

test('a different request still checks the current revision', async () => {
  const board = demoBoard('Анна')
  await board.updateTask(accept)
  await expect(board.updateTask({ ...accept, requestId: 'another-request' }))
    .rejects.toThrow('Поручение уже изменилось')
})

test('the assigned user can move a completed task back to in progress', async () => {
  const board = demoBoard('Олег')
  await expect(board.updateTask({ taskId: 't5', expectedRevision: 1, requestId: 'reopen', patch: { status: 'in_progress' } }))
    .resolves.toEqual({ revision: 2 })
  await expect(board.getTask('t5')).resolves.toMatchObject({ status: 'in_progress', revision: 2 })
})

test.each(['pending', 'rejected'])('a %s assignment rejects a work status change', async state => {
  const board = demoBoard('Анна')
  if (state === 'rejected') await board.updateTask({ ...accept, patch: { assignmentState: 'rejected' } })
  const expectedRevision = state === 'pending' ? 1 : 2
  await expect(board.updateTask({ taskId: 't1', expectedRevision, requestId: 'start', patch: { status: 'in_progress' } }))
    .rejects.toThrow('Этот переход недоступен')
  await expect(board.getTask('t1')).resolves.toMatchObject({ revision: expectedRevision, status: 'todo', assignmentState: state })
})

test('upgrading a v1 preview retains saved tasks and allows writes with receipts', async () => {
  const task = { id: 'existing', title: 'Сохранённое поручение', meetingId: 'm1', assignee: 'Анна', status: 'in_progress', revision: 4 }
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('replica-board-preview', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('tasks', { keyPath: 'id' }).add(task)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      request.result.close()
      resolve()
    }
  })

  const board = demoBoard('Анна')
  await expect(board.listTasks({})).resolves.toEqual([task])
  const command: TaskCommand = { taskId: 'existing', expectedRevision: 4, requestId: 'finish-existing', patch: { status: 'done' } }
  await expect(board.updateTask(command)).resolves.toEqual({ revision: 5 })
  await expect(board.updateTask(command)).resolves.toEqual({ revision: 5 })
})

test('a retry with a different rejection reason is a conflict and preserves the original decision', async () => {
  const board = demoBoard('Анна')
  const reject: TaskCommand = {
    ...accept, requestId: 'reject-t1',
    patch: { assignmentState: 'rejected', rejectionReason: 'Передать юристу' },
  }
  await board.updateTask(reject)
  await expect(board.updateTask({
    ...reject, patch: { ...reject.patch, rejectionReason: 'Отменено' },
  })).rejects.toThrow('Идентификатор запроса уже использован для другой команды')
  await expect(board.getTask('t1')).resolves.toMatchObject({
    revision: 2, assignmentState: 'rejected', rejectionReason: 'Передать юристу',
  })
})

test('request ID idempotency compares edit fields and the contents of externalRef', async () => {
  const board = demoBoard('Анна')
  await board.updateTask(accept)
  const editCmd: TaskCommand = {
    taskId: 't1',
    expectedRevision: 2,
    requestId: 'edit-t1',
    patch: {
      title: 'Новое название',
      dueDate: '2026-12-20',
      notes: 'Уточнение',
      archived: false,
      externalRef: { key: 'REP-1', url: 'https://linear.app/rep/issue/REP-1' },
    },
  }
  await expect(board.updateTask(editCmd)).resolves.toEqual({ revision: 3 })
  // Structurally identical replay succeeds idempotently
  await expect(board.updateTask({
    ...editCmd,
    patch: { ...editCmd.patch, externalRef: { key: 'REP-1', url: 'https://linear.app/rep/issue/REP-1' } },
  })).resolves.toEqual({ revision: 3 })
  // Changing any edit field with the same requestId conflicts
  await expect(board.updateTask({
    ...editCmd,
    patch: { ...editCmd.patch, title: 'Другое название' },
  })).rejects.toThrow('Идентификатор запроса уже использован для другой команды')
  await expect(board.updateTask({
    ...editCmd,
    patch: { ...editCmd.patch, externalRef: { ...editCmd.patch.externalRef, key: 'REP-2' } },
  })).rejects.toThrow('Идентификатор запроса уже использован для другой команды')
  await expect(board.updateTask({
    ...editCmd,
    patch: { ...editCmd.patch, externalRef: { ...editCmd.patch.externalRef, url: 'https://linear.app/rep/issue/REP-2' } },
  })).rejects.toThrow('Идентификатор запроса уже использован для другой команды')
})
