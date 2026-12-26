import type { TaskChange } from '../src/board'
import { loadAssignees, createStandBoard, apiBase, standaloneHref } from '../src/standBoard'
import { tasks } from './tasks'
const tokenKey = 'replica.session.token.v1'

const fetch = jest.fn<Promise<Response>, [url: string, init: RequestInit]>()

beforeEach(() => {
  Object.assign(global, { window: { location: { hostname: 'ift-1.brojs.ru' }, sessionStorage: {
    getItem: jest.fn(() => 'previous'), setItem: jest.fn(), removeItem: jest.fn(),
  } } })
  fetch.mockReset()
  jest.spyOn(global, 'fetch').mockImplementation((url, init) => fetch(String(url), init ?? {}))
})
afterEach(() => {
  Reflect.deleteProperty(global, 'window')
  jest.restoreAllMocks()
})
const respond = (data: unknown, status = 200) => fetch.mockResolvedValueOnce(new Response(JSON.stringify(data), { status }))

test('maps standalone API, board links and canonical source links by host', () => {
  for (const host of ['ift-1.brojs.ru', 'static.brojs.ru']) {
    expect(apiBase(host)).toBe('https://replica.readmepls.ru/api')
  }
  expect(apiBase('localhost')).toBe('/api')
  expect(standaloneHref('/sources/m1/segments/s1', 'ift-1.brojs.ru')).toBe('/meetings-intake#/sources/m1/segments/s1')
  expect(standaloneHref('/sources/m1/segments/s1', 'localhost')).toBe('/sources/m1/segments/s1')
  expect(standaloneHref('/board/tasks/t1', 'ift-1.brojs.ru')).toBe('/meetings-board#/board/tasks/t1')
})

test('shares the session handshake, rotates the token and sends a revisioned actor update', async () => {
  const board = createStandBoard(() => 'Олег')
  respond({ sessionToken: 'rotated' })
  respond({ tasks })
  respond(tasks[0])
  const [list, task] = await Promise.all([board.listTasks({ meetingId: 'm1' }), board.getTask('t/1')])
  expect(list).toEqual(tasks.filter(t => t.meetingId === 'm1'))
  expect(task).toEqual(tasks[0])
  expect(window.sessionStorage.setItem).toHaveBeenCalledWith(tokenKey, 'rotated')
  respond({ ...tasks[0], revision: 2 })
  await board.updateTask({ taskId: 't/1', expectedRevision: 1, requestId: 'r1', patch: { status: 'done' } })
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(['/session', '/tasks', '/tasks/t%2F1', '/tasks/t%2F1']
    .map(path => 'https://replica.readmepls.ru/api' + path))
  for (const [index, [, init]] of fetch.mock.calls.entries()) {
    expect(init.credentials).toBe('include')
    expect(new Headers(init.headers).get('X-Replica-Session')).toBe(index === 0 ? 'previous' : 'rotated')
  }
  const init = fetch.mock.calls[3][1]
  expect(init.method).toBe('POST')
  expect(JSON.parse(String(init.body))).toEqual({ expectedRevision: 1, requestId: 'r1', actor: 'Олег', patch: { status: 'done' } })
})

test('uses memory when storage is denied, retries a failed session and returns null for missing tasks', async () => {
  Object.defineProperty(window, 'sessionStorage', { get() { throw Error('denied') } })
  const board = createStandBoard(() => 'Анна')
  fetch.mockRejectedValueOnce(new TypeError('timeout'))
  await expect(board.listTasks({})).rejects.toThrow('timeout')
  respond({ sessionToken: 'memory' })
  respond({ detail: 'missing' }, 404)
  expect(await board.getTask('gone')).toBeNull()
  expect(new Headers(fetch.mock.calls[2][1].headers).get('X-Replica-Session')).toBe('memory')
})

test.each([400, 500])('surfaces API errors (%s)', async status => {
  respond({ sessionToken: 'test' })
  respond({ detail: 'Ошибка сервера' }, status)
  await expect(createStandBoard(() => 'Анна').listTasks({})).rejects.toThrow('Ошибка сервера')
})

test('scopes BroadcastChannel sync notifications and ignores unscoped or foreign-scope messages', async () => {
  const board = createStandBoard(() => 'Анна')
  const peer = new BroadcastChannel('replica-sync-v1')
  const received: Array<TaskChange | undefined> = []
  let resolveNext!: (change: TaskChange | undefined) => void
  if (!board.subscribe) throw new Error('Missing task subscription')
  const unsubscribe = board.subscribe('task', change => {
    received.push(change)
    resolveNext?.(change)
  })
  try {
    // Unscoped and foreign-scope (sandbox / another team / another API base) messages must be ignored.
    peer.postMessage({ entity: 'task' })
    peer.postMessage({ entity: 'task', scope: 'sandbox:/api:legacy' })
    peer.postMessage({ entity: 'task', scope: 'live:https://replica.readmepls.ru/api:team-other' })

    let incoming = new Promise<TaskChange | undefined>(resolve => { resolveNext = resolve })
    peer.postMessage({ entity: 'task', scope: 'stand:https://replica.readmepls.ru/api:anon' })
    expect(await incoming).toBeUndefined()
    expect(received).toEqual([undefined])

    incoming = new Promise<TaskChange | undefined>(resolve => { resolveNext = resolve })
    respond({ sessionToken: 'test' })
    respond({ ...tasks[0], revision: 2 })
    await board.updateTask({ taskId: tasks[0].id, expectedRevision: 1, requestId: 'save', patch: { status: 'done' } })
    expect(await incoming).toEqual({ id: tasks[0].id, revision: 2 })
  } finally {
    unsubscribe()
    peer.close()
  }
})

test('refreshes the session once and retries when a task request returns 401', async () => {
  const board = createStandBoard(() => 'Анна')
  respond({ sessionToken: 'stale' })
  respond({ detail: 'expired' }, 401)
  respond({ sessionToken: 'fresh' })
  respond({ tasks })

  const result = await board.listTasks({})
  expect(result).toEqual(tasks)
  expect(window.sessionStorage.removeItem).toHaveBeenCalledWith(tokenKey)
  expect(window.sessionStorage.setItem).toHaveBeenLastCalledWith(tokenKey, 'fresh')
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(['/session', '/tasks', '/session', '/tasks']
    .map(path => 'https://replica.readmepls.ru/api' + path))
  expect(new Headers(fetch.mock.calls[1][1].headers).get('X-Replica-Session')).toBe('stale')
  expect(new Headers(fetch.mock.calls[2][1].headers).get('X-Replica-Session')).toBeNull()
  expect(new Headers(fetch.mock.calls[3][1].headers).get('X-Replica-Session')).toBe('fresh')
})

test('a write retried after 401 keeps its command ID, revision and body and uses the new token', async () => {
  const board = createStandBoard(() => 'Анна')
  respond({ sessionToken: 'stale' })
  respond({ detail: 'expired' }, 401)
  respond({ sessionToken: 'fresh' })
  respond({ ...tasks[0], status: 'done', revision: 2 })
  await board.updateTask({
    taskId: 't1', requestId: 'finish-once', expectedRevision: 1, patch: { status: 'done' },
  })
  const writes = fetch.mock.calls.filter(([url]) => url.endsWith('/tasks/t1'))
  expect(writes.map(([, init]) => new Headers(init.headers).get('X-Replica-Session')))
    .toEqual(['stale', 'fresh'])
  for (const [, init] of writes) {
    expect(init.method).toBe('POST')
    expect(JSON.parse(String(init.body))).toEqual({
      actor: 'Анна', expectedRevision: 1, requestId: 'finish-once', patch: { status: 'done' },
    })
  }
})

test('surfaces 401 if the retried request after session refresh still fails', async () => {
  const board = createStandBoard(() => 'Анна')
  respond({ sessionToken: 'stale' })
  respond({ detail: 'expired' }, 401)
  respond({ sessionToken: 'fresh' })
  respond({ detail: 'still unauthorized' }, 401)

  await expect(board.listTasks({})).rejects.toThrow('still unauthorized')
  expect(fetch).toHaveBeenCalledTimes(4)
})

test('accepts optional sourceRevisionId in task payloads and rejects non-string values', async () => {
  const board = createStandBoard(() => 'Анна')
  const withRevision = { ...tasks[0], source: { ...tasks[0].source, sourceRevisionId: 'r2' } }
  const withNullRevision = { ...tasks[1], source: { ...tasks[1].source, sourceRevisionId: null } }
  const published = { ...tasks[2], sourceRevisionId: 'm3-r1' }
  respond({ sessionToken: 'ok' })
  respond({ tasks: [withRevision, withNullRevision, published] })

  expect(await board.listTasks({})).toEqual([withRevision, withNullRevision, published])

  respond({ tasks: [{ ...tasks[0], source: { ...tasks[0].source, sourceRevisionId: 123 } }] })
  await expect(board.listTasks({})).rejects.toThrow('Не удалось прочитать поручение.')
  respond({ ...published, sourceRevisionId: 123 })
  await expect(board.getTask(published.id)).rejects.toThrow('Не удалось прочитать поручение.')
})

test('uses a validated custom apiBaseUrl override and ignores untrusted origins', async () => {
  const customBoard = createStandBoard(() => 'Анна', '/proxy-api/')
  respond({ sessionToken: 'ok' })
  respond({ tasks })
  expect(await customBoard.listTasks({})).toEqual(tasks)
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(['/proxy-api/session', '/proxy-api/tasks'])

  fetch.mockClear()
  const safeFallbackBoard = createStandBoard(() => 'Анна', 'https://evil.example/api')
  respond({ sessionToken: 'ok' })
  respond({ tasks })
  expect(await safeFallbackBoard.listTasks({})).toEqual(tasks)
  expect(fetch.mock.calls.map(([url]) => url)).toEqual([
    'https://replica.readmepls.ru/api/session',
    'https://replica.readmepls.ru/api/tasks',
  ])
})

test('reopening a completed task goes through the API and reads pass the host signal', async () => {
  const board = createStandBoard(() => 'Олег')
  const controller = new AbortController()
  respond({ sessionToken: 'rotated' })
  respond({ tasks })
  await board.listTasks({}, controller.signal)
  expect(fetch.mock.calls[1][1].signal).toBe(controller.signal)
  const done = { ...tasks[4], status: 'done' }
  respond({ ...done, status: 'in_progress', revision: done.revision + 1 })
  const updated = await board.updateTask({
    taskId: done.id, expectedRevision: done.revision, requestId: 'reopen', patch: { status: 'in_progress' },
  })
  expect(updated).toMatchObject({ id: done.id, status: 'in_progress', revision: done.revision + 1 })
  const [url, init] = fetch.mock.calls[2]
  expect(url).toBe('https://replica.readmepls.ru/api/tasks/' + encodeURIComponent(done.id))
  expect(init.method).toBe('POST')
  expect(JSON.parse(String(init.body))).toEqual({
    expectedRevision: done.revision, requestId: 'reopen', actor: 'Олег', patch: { status: 'in_progress' },
  })
})

test('team choices use the shell session directly and only include writable members', async () => {
  respond({ members: [
    { id: 'a', name: 'Лена', role: 'member' },
    { id: 'b', name: 'Иван', role: 'viewer' },
    { id: 'c', name: 'Иван', role: 'lead' },
    { id: 'd', name: 'Ольга', role: 'owner', email: 'private@example.test' },
  ] })
  expect(await loadAssignees('/team-api')).toEqual([
    { id: 'a', name: 'Лена' }, { id: 'c', name: 'Иван' }, { id: 'd', name: 'Ольга' },
  ])
  expect(fetch).toHaveBeenCalledTimes(1)
  const [url, options] = fetch.mock.calls[0]
  expect(url).toBe('/team-api/team/members')
  expect(options.credentials).toBe('include')
  expect(new Headers(options.headers).get('X-Replica-Session')).toBe('previous')
})

test.each([400, 500])('a failed directory request (%i) cannot offer an otherwise valid assignee', async status => {
  respond({ members: [{ id: 'a', name: 'Анна', role: 'lead' }] }, status)
  await expect(loadAssignees()).rejects.toThrow('Не удалось загрузить участников')
})

test('a successful directory response with malformed IDs cannot be used for assignment', async () => {
  respond({ members: [{ id: 1, name: 'Анна', role: 'lead' }] })
  await expect(loadAssignees()).rejects.toThrow('Не удалось загрузить участников')
})

test('does not trust malformed task bindings', async () => {
  respond({ sessionToken: 'rotated' })
  respond({ ...tasks[0], assigneeUserId: 2 })
  await expect(createStandBoard(() => 'Анна').getTask('t1')).rejects.toThrow()
})

test('treats unauthenticated team session payload as 401', async () => {
  respond({ authMode: 'team', authenticated: false })
  await expect(createStandBoard(() => 'Анна').listTasks({})).rejects.toMatchObject({ status: 401 })
})

test('filters tasks by assignee case-insensitively', async () => {
  const upperTask = { ...tasks[0], id: 't-upper', assignee: 'АННА' }
  respond({ sessionToken: 'tok' })
  respond({ tasks: [upperTask, tasks[1]] })
  const result = await createStandBoard(() => 'Анна').listTasks({ assignee: 'Анна' })
  expect(result).toEqual([upperTask])
})

test('accepts cookie-authenticated team session payloads without sessionToken', async () => {
  ;(window.sessionStorage.getItem as jest.Mock).mockReturnValue(null)
  const board = createStandBoard(() => 'Анна')
  respond({ ok: true, mode: 'team', authenticated: true })
  respond({ tasks })
  expect(await board.listTasks({})).toEqual(tasks)
  expect(window.sessionStorage.setItem).not.toHaveBeenCalled()
  expect(new Headers(fetch.mock.calls[1][1].headers).get('X-Replica-Session')).toBeNull()
  expect(fetch.mock.calls[1][1].credentials).toBe('include')
})

test('loadAssignees invokes onUnauthorized and throws 401 when team members returns 401', async () => {
  const onUnauthorized = jest.fn()
  respond({ detail: 'expired' }, 401)
  await expect(loadAssignees('/team-api', undefined, onUnauthorized)).rejects.toMatchObject({ status: 401 })
  expect(onUnauthorized).toHaveBeenCalledTimes(1)
})

test('does not replay POST mutations in team mode when session refresh reports unauthenticated', async () => {
  const board = createStandBoard(() => 'Анна')
  respond({ sessionToken: 'team-tok' })
  respond({ detail: 'expired' }, 401)
  respond({ ok: true, mode: 'team', authenticated: false })

  await expect(board.updateTask({
    taskId: tasks[0].id, expectedRevision: 1, requestId: 'r-no-replay', patch: { status: 'done' },
  })).rejects.toMatchObject({ status: 401 })
  expect(fetch.mock.calls.filter(([url]) => url.includes('/tasks/'))).toHaveLength(1)
})

test('tolerates BroadcastChannel SecurityError in restricted iframe environments', async () => {
  const OriginalBC = globalThis.BroadcastChannel
  Object.defineProperty(globalThis, 'BroadcastChannel', {
    configurable: true,
    value: class BrokenBC {
      constructor() { throw new DOMException('Blocked', 'SecurityError') }
    },
  })
  try {
    const board = createStandBoard(() => 'Анна')
    const unsub = board.subscribe?.('task', () => {})
    expect(typeof unsub).toBe('function')
    unsub?.()
    respond({ sessionToken: 'tok' })
    respond({ ...tasks[0], revision: 2 })
    await expect(board.updateTask({
      taskId: tasks[0].id, expectedRevision: 1, requestId: 'r-bc', patch: { status: 'done' },
    })).resolves.toMatchObject({ revision: 2 })
  } finally {
    Object.defineProperty(globalThis, 'BroadcastChannel', { configurable: true, value: OriginalBC })
  }
})
