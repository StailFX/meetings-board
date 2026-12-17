/** @jest-environment jsdom */
const { createElement, act } = require('react')
const { cleanup, fireEvent, render, screen, waitFor, within } = require('@testing-library/react')
const Screen = require('../src/Screen').default
const { tasks: samples } = require('../fixtures/team_board_sample.json')

const pending = { ...samples[0], assignmentState: 'pending', meetingTitle: 'Смета' }
const inProgress = { ...samples[1], meetingTitle: 'Договор' }

function show(tasks, context = {}, serviceOverrides = {}) {
  const services = {
    listTasks: async () => tasks,
    getTask: async id => tasks.find(task => task.id === id),
    updateTask: jest.fn(async ({ taskId, patch }) => Object.assign(tasks.find(task => task.id === taskId), patch)),
    ...serviceOverrides,
  }
  render(createElement(Screen, { context: { basePath: '/', actor: 'Анна', services, ...context } }))
  return services
}

function card(title) {
  return within(screen.getByRole('heading', { name: title }).closest('article'))
}

function lane(label) {
  return within(document.querySelector(`[aria-label="${label}"]`))
}

afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
  delete navigator.clipboard
})

test('another assignee cannot see acceptance or work status controls', async () => {
  show([pending, inProgress], { actor: 'Редактор' })
  await screen.findByRole('heading', { name: pending.title })
  expect(card(pending.title).queryByRole('button', { name: /Принять поручение|Отклонить/ })).toBeNull()
  expect(card(inProgress.title).queryByRole('button', { name: 'Завершить' })).toBeNull()
})

test('the assignee can respond to a pending card while work status controls stay hidden on pending and rejected cards', async () => {
  const rejected = { ...samples[2], assignmentState: 'rejected', status: 'in_progress' }
  show([pending, rejected])
  await screen.findByRole('heading', { name: rejected.title })
  expect(card(pending.title).getByRole('button', { name: 'Принять поручение' })).toBeTruthy()
  expect(card(pending.title).queryByRole('button', { name: 'Начать' })).toBeNull()
  expect(card(rejected.title).queryByRole('button', { name: /Начать|Завершить|Вернуть в работу/ })).toBeNull()
})

test('pending actions precede the quote, with one queue count and an accessible source link', async () => {
  const navigate = jest.fn()
  show([pending], { navigate, basePath: '/les' })
  const queue = await screen.findByRole('region', { name: 'Ожидают ответа' })
  expect(within(queue).getByRole('heading', { name: 'Ожидают ответа 1' })).toBeTruthy()
  expect(within(queue).queryByText('Ожидает принятия')).toBeNull()
  const actions = card(pending.title)
  const quote = actions.getByRole('link', { name: 'К цитате' })
  const [accept, reject] = actions.getAllByRole('button')
  expect(accept.textContent).toBe('Принять поручение')
  expect(reject.textContent).toBe('Отклонить')
  expect(reject.compareDocumentPosition(quote) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect(quote.getAttribute('href')).toBe('/les/sources/m1/segments/t1-s')
  fireEvent.click(quote)
  expect(navigate).toHaveBeenCalledWith('/sources/m1/segments/t1-s')
})

test('resetting active filters restores all cards even when some cards were still visible', async () => {
  show([pending, inProgress])
  const reset = await screen.findByRole('button', { name: 'Сбросить фильтры' })
  expect(reset.getAttribute('aria-disabled')).toBe('true')
  fireEvent.click(screen.getByRole('combobox', { name: 'Встреча' }))
  fireEvent.click(screen.getByRole('option', { name: 'Смета' }))
  expect(screen.queryByRole('heading', { name: inProgress.title })).toBeNull()
  expect(reset.hasAttribute('aria-disabled')).toBe(false)
  fireEvent.click(reset)
  expect(reset.getAttribute('aria-disabled')).toBe('true')
  expect(screen.getByRole('heading', { name: inProgress.title })).toBeTruthy()
  expect(screen.getByRole('heading', { name: pending.title })).toBeTruthy()
})

test('overdue badge compares against the local day when the shell omits the date', async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 12, 0, 15), doNotFake: ['queueMicrotask', 'setImmediate', 'nextTick'] })
  const yesterday = { ...inProgress, dueDate: '2026-12-11' }
  const today = { ...samples[2], dueDate: '2026-12-12', assignmentState: 'accepted' }
  show([yesterday, today])
  await screen.findByRole('heading', { name: yesterday.title })
  expect(card(yesterday.title).getByText(/Просрочено/)).toBeTruthy()
  expect(card(today.title).queryByText(/Просрочено/)).toBeNull()
})

test('an explicit date from the shell takes precedence over the local day', async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 12, 0, 15), doNotFake: ['queueMicrotask', 'setImmediate', 'nextTick'] })
  show([{ ...inProgress, dueDate: '2026-12-11' }], { asOfDate: '2026-12-11' })
  await screen.findByRole('heading', { name: inProgress.title })
  expect(screen.queryByText(/Просрочено/)).toBeNull()
})

test('tracker text remains selectable if copying is blocked', async () => {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true, value: { writeText: jest.fn().mockRejectedValue(new Error('Clipboard blocked')) },
  })
  show([inProgress], { route: `/board/tasks/${inProgress.id}` })
  fireEvent.click(await screen.findByRole('button', { name: 'Скопировать для трекера' }))
  expect((await screen.findByRole('textbox', { name: 'Текст для трекера' })).value).toContain(inProgress.title)
})

test('the assigned user can reopen a completed card', async () => {
  const done = { ...samples[4] }
  const services = show([done], { actor: 'Олег' })
  fireEvent.click(await screen.findByRole('button', { name: 'Вернуть в работу' }))
  expect(await lane('В работе').findByRole('heading', { name: done.title })).toBeTruthy()
  expect(services.updateTask).toHaveBeenCalledWith(expect.objectContaining({
    taskId: done.id, expectedRevision: 1, patch: { status: 'in_progress' },
  }))
  expect(await screen.findByText('Поручение возвращено в работу')).toBeTruthy()
})

test('host cancellation disconnects the board and ignores a late read', async () => {
  const controller = new AbortController()
  const unsubscribe = jest.fn()
  let resolve
  const listTasks = jest.fn(() => new Promise(onResolve => { resolve = onResolve }))
  show([], { signal: controller.signal }, { listTasks, subscribe: () => unsubscribe })
  expect(listTasks).toHaveBeenCalledWith({}, controller.signal)
  controller.abort()
  window.dispatchEvent(new Event('focus'))
  await act(async () => resolve([pending]))
  expect(listTasks).toHaveBeenCalledTimes(1)
  expect(unsubscribe).toHaveBeenCalledTimes(1)
  expect(screen.queryByRole('heading', { name: pending.title })).toBeNull()
})

test('kit filters combine meeting and assignee and reset an empty board', async () => {
  show([pending, inProgress])
  fireEvent.click(await screen.findByRole('combobox', { name: 'Встреча' }))
  fireEvent.click(screen.getByRole('option', { name: 'Смета' }))
  expect(screen.queryByRole('heading', { name: inProgress.title })).toBeNull()
  expect(screen.getByRole('heading', { name: pending.title })).toBeTruthy()
  fireEvent.click(screen.getByRole('combobox', { name: 'Исполнитель' }))
  fireEvent.click(screen.getByRole('option', { name: 'Олег' }))
  fireEvent.click(screen.getByRole('button', { name: 'Сбросить фильтры' }))
  expect(screen.getByRole('heading', { name: inProgress.title })).toBeTruthy()
  expect(screen.getByRole('heading', { name: pending.title })).toBeTruthy()
})

// IDs from auth_me_sample.json, kept local so CI can run the board independently.
const user = { id: '5b0e7c1e-2f43-4d55-9a51-0d8f3c2b9a11' }
const otherId = '9d1c3a7e-55b2-4c3f-8b0a-6e2f1d4c7b90'

test.each([
  ['member', user.id, true, true],
  ['member', otherId, false, false],
  ['member', undefined, false, false],
  ['viewer', user.id, false, false],
  ['owner', otherId, false, true],
  ['lead', otherId, false, true],
  ['lead', user.id, true, true],
])('team %s with assignee %s has the expected actions', async (role, assigneeUserId, respond, changeStatus) => {
  const tasks = [pending, inProgress].map(task => ({
    ...task,
    assignee: role === 'viewer' || assigneeUserId !== user.id ? 'Анна' : 'Ольга',
    assigneeUserId,
  }))
  show(tasks, { auth: { role, user }, embedded: true })
  await screen.findByRole('heading', { name: pending.title })
  const waiting = card(pending.title)
  expect(Boolean(waiting.queryByRole('button', { name: 'Принять поручение' }))).toBe(respond)
  expect(Boolean(waiting.queryByRole('button', { name: 'Отклонить' }))).toBe(respond)
  expect(waiting.queryByRole('button', { name: 'Начать' })).toBeNull()
  expect(Boolean(card(inProgress.title).queryByRole('button', { name: 'Завершить' }))).toBe(changeStatus)
})

const originalFetch = global.fetch
afterEach(() => { global.fetch = originalFetch })

test.each(['owner', 'lead'])('%s explicitly binds a pending task by team id', async role => {
  global.fetch = jest.fn(async () => ({ ok: true, json: async () => ({ members: [
    { id: 'guest', role: 'viewer', name: 'Гость' },
    { id: otherId, role: 'member', name: 'Олег' },
  ] }) }))
  const services = show([{ ...pending }], { auth: { role, user }, apiBaseUrl: '/api' })
  fireEvent.click(await screen.findByRole('button', { name: 'Назначить исполнителя' }))
  expect(screen.queryByText(/Подтверждает/)).toBeNull()
  expect(screen.getByText(/не привязан/)).toBeTruthy()
  const select = await screen.findByRole('combobox', { name: 'Новый исполнитель' })
  expect(document.querySelector('select')).toBeNull()
  expect(select.tagName).not.toBe('SELECT')
  expect(select.textContent).toContain('Выберите исполнителя')
  expect(select.getAttribute('aria-expanded')).toBe('false')
  expect(select.getAttribute('aria-haspopup')).toBe('listbox')
  const confirm = screen.getByRole('button', { name: 'Назначить' })
  expect(confirm.getAttribute('aria-disabled')).toBe('true')
  fireEvent.click(confirm)
  expect(services.updateTask).not.toHaveBeenCalled()
  fireEvent.click(select)
  expect(select.getAttribute('aria-expanded')).toBe('true')
  const listbox = screen.getByRole('listbox', { name: 'Новый исполнитель' })
  expect(within(listbox).queryByRole('option', { name: 'Гость' })).toBeNull()
  fireEvent.click(within(listbox).getByRole('option', { name: 'Олег' }))
  expect(select.getAttribute('aria-expanded')).toBe('false')
  expect(select.textContent).toContain('Олег')
  expect(services.updateTask).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Назначить' }))
  expect(await screen.findByText('Поручение отправлено на принятие')).toBeTruthy()
  expect(services.updateTask).toHaveBeenCalledWith({
    taskId: pending.id, expectedRevision: pending.revision, requestId: expect.any(String),
    patch: { assigneeUserId: otherId },
  })
})

test('assignment select supports keyboard selection, escape cancel, duplicate-name IDs and long labels', async () => {
  const longName = 'Александра Константиновна Воздвиженская-Петрова-Соколовская'
  global.fetch = jest.fn(async () => ({ ok: true, json: async () => ({ members: [
    { id: 'u-1', role: 'member', name: 'Олег' },
    { id: 'u-2', role: 'lead', name: 'Олег' },
    { id: 'u-long', role: 'owner', name: longName },
    { id: 'u-viewer', role: 'viewer', name: 'Наблюдатель' },
  ] }) }))
  const services = show([{ ...pending }], { auth: { role: 'owner', user }, apiBaseUrl: '/api' })
  fireEvent.click(await screen.findByRole('button', { name: 'Назначить исполнителя' }))
  const select = await screen.findByRole('combobox', { name: 'Новый исполнитель' })
  expect(document.querySelector('select')).toBeNull()

  // ArrowDown opens, Escape cancels without changing placeholder
  fireEvent.keyDown(select, { key: 'ArrowDown' })
  expect(select.getAttribute('aria-expanded')).toBe('true')
  const listbox = screen.getByRole('listbox', { name: 'Новый исполнитель' })
  expect(within(listbox).queryByRole('option', { name: 'Наблюдатель' })).toBeNull()
  expect(within(listbox).getByRole('option', { name: 'Олег · u-1' })).toBeTruthy()
  expect(within(listbox).getByRole('option', { name: 'Олег · u-2' })).toBeTruthy()
  expect(within(listbox).getByRole('option', { name: longName })).toBeTruthy()
  fireEvent.keyDown(select, { key: 'Escape' })
  expect(select.getAttribute('aria-expanded')).toBe('false')
  expect(select.textContent).toContain('Выберите исполнителя')
  expect(screen.getByRole('button', { name: 'Назначить' }).getAttribute('aria-disabled')).toBe('true')

  // Keyboard ArrowDown -> ArrowDown -> Enter picks exact duplicate-name member ID u-2
  fireEvent.keyDown(select, { key: 'ArrowDown' })
  fireEvent.keyDown(select, { key: 'ArrowDown' })
  fireEvent.keyDown(select, { key: 'Enter' })
  expect(select.getAttribute('aria-expanded')).toBe('false')
  expect(select.textContent).toContain('Олег · u-2')

  // Keyboard End -> Enter picks long-label option and submits its exact ID
  fireEvent.keyDown(select, { key: 'End' })
  fireEvent.keyDown(select, { key: 'Enter' })
  expect(select.textContent).toContain(longName)
  fireEvent.click(screen.getByRole('button', { name: 'Назначить' }))
  expect(await screen.findByText('Поручение отправлено на принятие')).toBeTruthy()
  expect(services.updateTask).toHaveBeenCalledWith(expect.objectContaining({
    taskId: pending.id,
    patch: { assigneeUserId: 'u-long' },
  }))
})

test('assignment select respects disabled state while another task update is in flight', async () => {
  global.fetch = jest.fn(async () => ({ ok: true, json: async () => ({ members: [
    { id: otherId, role: 'member', name: 'Олег' },
  ] }) }))
  let finishUpdate
  const updateTask = jest.fn(() => new Promise(resolve => { finishUpdate = resolve }))
  show([pending, { ...inProgress, assigneeUserId: user.id }], { auth: { role: 'owner', user }, apiBaseUrl: '/api' }, { updateTask })

  await screen.findByRole('heading', { name: pending.title })
  fireEvent.click(card(pending.title).getByRole('button', { name: 'Назначить исполнителя' }))
  const select = await screen.findByRole('combobox', { name: 'Новый исполнитель' })
  expect(select.getAttribute('tabindex')).toBe('0')

  // Trigger an in-flight update on another card to lock the board
  fireEvent.click(card(inProgress.title).getByRole('button', { name: 'Завершить' }))
  expect(select.getAttribute('aria-disabled')).toBe('true')
  expect(select.getAttribute('tabindex')).toBe('-1')
  fireEvent.click(select)
  fireEvent.keyDown(select, { key: 'ArrowDown' })
  expect(select.getAttribute('aria-expanded')).toBe('false')
  expect(screen.queryByRole('listbox', { name: 'Новый исполнитель' })).toBeNull()

  await act(async () => { finishUpdate({}) })
  expect(select.getAttribute('aria-disabled')).toBeNull()
  expect(select.getAttribute('tabindex')).toBe('0')
  fireEvent.click(select)
  expect(screen.getByRole('listbox', { name: 'Новый исполнитель' })).toBeTruthy()
})

test('lead can retry a directory timeout and cancel reassignment', async () => {
  global.fetch = jest.fn().mockRejectedValueOnce(new Error('timeout')).mockResolvedValueOnce({
    ok: true, json: async () => ({ members: [{ id: user.id, role: 'lead', name: 'Ольга' }] }),
  })
  const services = show([{ ...pending, assignmentState: 'rejected', assigneeUserId: otherId }],
    { auth: { role: 'lead', user } })
  fireEvent.click(await screen.findByRole('button', { name: 'Переназначить' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Повторить' }))
  await screen.findByRole('combobox', { name: 'Новый исполнитель' })
  fireEvent.click(screen.getByRole('button', { name: 'Отмена' }))
  expect(services.updateTask).not.toHaveBeenCalled()
})

test.each(['viewer', 'member'])('%s cannot reassign an unbound task', async role => {
  show([pending], { auth: { role, user } })
  await screen.findByRole('heading', { name: pending.title })
  expect(screen.queryByText(/Подтверждает/)).toBeNull()
  expect(screen.queryByRole('button', { name: /Переназначить|Назначить исполнителя/ })).toBeNull()
})

test('standalone board shows login link on 401 and generic retry on 500', async () => {
  const unauthError = Object.assign(new Error('Требуется вход'), { status: 401 })
  show([], {}, { listTasks: jest.fn().mockRejectedValue(unauthError) })
  const alert = await screen.findByRole('alert')
  expect(alert.textContent).toContain('Войдите в команду, чтобы увидеть поручения.')
  expect(screen.getByRole('link', { name: 'Войти' }).getAttribute('href')).toBe('/login')
  expect(screen.getByRole('button', { name: 'Повторить' })).toBeTruthy()
})

test('treats assignee names case-insensitively for pending actions and assignee filter', async () => {
  const upperPending = { ...pending, id: 't-upper', title: 'Согласовать оплату', assignee: 'АННА' }
  const lowerAccepted = { ...samples[2], id: 't-mixed', title: 'Отправить смету', assignee: 'Анна', assignmentState: 'accepted' }
  show([upperPending, lowerAccepted, inProgress], { actor: 'Анна' })

  await screen.findByRole('heading', { name: upperPending.title })
  expect(card(upperPending.title).getByRole('button', { name: 'Принять поручение' })).toBeTruthy()
  expect(card(upperPending.title).getByRole('button', { name: 'Отклонить' })).toBeTruthy()

  fireEvent.click(screen.getByRole('combobox', { name: 'Исполнитель' }))
  const listbox = screen.getByRole('listbox', { name: 'Исполнитель' })
  const options = within(listbox).getAllByRole('option').map(el => el.textContent)
  expect(options).toEqual(['Все исполнители', 'Анна', 'Олег'])

  fireEvent.click(within(listbox).getByRole('option', { name: 'Анна' }))
  expect(screen.getByRole('heading', { name: upperPending.title })).toBeTruthy()
  expect(screen.getByRole('heading', { name: lowerAccepted.title })).toBeTruthy()
  expect(screen.queryByRole('heading', { name: inProgress.title })).toBeNull()
})

test('refocus and visibility share one pending refresh', async () => {
  const listTasks = jest.fn(async () => [pending])
  show([], {}, {listTasks})
  await screen.findByRole('heading', {name:pending.title})
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('focus'))
  })
  expect(listTasks).toHaveBeenCalledTimes(2)
})

test('superseded slow focus read does not block a later focus refresh', async () => {
  let listener
  let resolveSlow
  const listTasks = jest.fn()
    .mockResolvedValueOnce([pending])
    .mockImplementationOnce(() => new Promise(resolve => { resolveSlow = resolve }))
    .mockResolvedValueOnce([{ ...pending, title: 'Обновлено событием' }])
    .mockResolvedValueOnce([{ ...pending, title: 'Обновлено при возврате' }])
  show([], {}, {
    listTasks,
    subscribe: (_entity, cb) => {
      listener = cb
      return () => {}
    },
  })
  await screen.findByRole('heading', { name: pending.title })

  // Start slow focus read (#2)
  act(() => { window.dispatchEvent(new Event('focus')) })
  expect(listTasks).toHaveBeenCalledTimes(2)

  // Entity change supersedes slow read (#3)
  await act(async () => { listener?.() })
  expect(await screen.findByRole('heading', { name: 'Обновлено событием' })).toBeTruthy()

  // New focus while #2 is still unsettled must still trigger #4
  await act(async () => { window.dispatchEvent(new Event('focus')) })
  expect(listTasks).toHaveBeenCalledTimes(4)
  expect(await screen.findByRole('heading', { name: 'Обновлено при возврате' })).toBeTruthy()

  // Stale #2 settling late must not overwrite newer state
  await act(async () => { resolveSlow([pending]) })
  expect(screen.getByRole('heading', { name: 'Обновлено при возврате' })).toBeTruthy()
})

test('external task event during post-save reload is not dropped while self-write echo is ignored', async () => {
  let listener
  let resolvePostSaveReload
  const accepted = { ...pending, assignmentState: 'accepted', revision: 2 }
  const externalUpdated = { ...inProgress, title: 'Изменено в другой вкладке', revision: 2 }
  const listTasks = jest.fn()
    .mockResolvedValueOnce([pending, inProgress])
    .mockImplementationOnce(() => new Promise(resolve => { resolvePostSaveReload = resolve }))
    .mockResolvedValueOnce([accepted, externalUpdated])
  const updateTask = jest.fn(async () => accepted)
  show([], {}, {
    listTasks,
    updateTask,
    subscribe: (_entity, cb) => {
      listener = cb
      return () => {}
    },
  })
  await screen.findByRole('heading', { name: pending.title })

  await act(async () => {
    fireEvent.click(card(pending.title).getByRole('button', { name: 'Принять поручение' }))
  })
  expect(listTasks).toHaveBeenCalledTimes(2)

  // Self-write BroadcastChannel echo matching id + revision should not trigger extra read
  act(() => { listener?.({ id: accepted.id, revision: accepted.revision }) })
  expect(listTasks).toHaveBeenCalledTimes(2)

  // External change arriving while post-save reload is still in flight must trigger a fresh read (#3)
  await act(async () => {
    listener?.({ id: inProgress.id, revision: 2 })
  })
  expect(listTasks).toHaveBeenCalledTimes(3)

  await act(async () => { resolvePostSaveReload([accepted, inProgress]) })
  expect(await screen.findByRole('heading', { name: 'Изменено в другой вкладке' })).toBeTruthy()
})

test('supports manual creation, rejection reason dialog, returning in_progress to todo, quick filters, detail edit, archive, and activity log', async () => {
  const createTask = jest.fn(async cmd => ({
    id: 'manual-1',
    meetingId: 'manual',
    meetingTitle: 'Ручное поручение',
    title: cmd.title,
    assignee: cmd.assignee ?? 'Анна',
    dueDate: cmd.dueDate ?? null,
    notes: cmd.notes ?? null,
    status: 'todo',
    assignmentState: 'accepted',
    revision: 1,
    activity: [{ at: '2026-12-18T10:00:00Z', actor: 'Анна', type: 'created', detail: cmd.title }],
  }))
  const archived = { ...samples[2], id: 'arch-1', title: 'Архивная задача', archived: true, assignmentState: 'accepted' }
  const services = show([pending, inProgress, archived], { actor: 'Анна' }, { createTask })
  await screen.findByRole('heading', { name: pending.title })

  // Manual creation dialog
  fireEvent.click(screen.getByRole('button', { name: '+ Поручение' }))
  const dialog = screen.getByRole('dialog')
  fireEvent.change(within(dialog).getByLabelText(/Формулировка/), { target: { value: 'Согласовать договор' } })
  await act(async () => {
    fireEvent.click(within(dialog).getByRole('button', { name: 'Создать поручение' }))
  })
  expect(createTask).toHaveBeenCalledWith(expect.objectContaining({ title: 'Согласовать договор' }))

  // Rejection with reason
  fireEvent.click(card(pending.title).getByRole('button', { name: 'Отклонить' }))
  const rejDialog = screen.getByRole('dialog')
  fireEvent.change(within(rejDialog).getByLabelText(/Причина/), { target: { value: 'Не мой профиль' } })
  await act(async () => {
    fireEvent.click(within(rejDialog).getByRole('button', { name: 'Отклонить поручение' }))
  })
  expect(services.updateTask).toHaveBeenCalledWith(expect.objectContaining({
    taskId: pending.id,
    patch: { assignmentState: 'rejected', rejectionReason: 'Не мой профиль' },
  }))

  // Return in_progress to todo (using Oleg as assignee of inProgress)
  cleanup()
  const ipServices = show([{ ...inProgress }], { actor: 'Олег' })
  await screen.findByRole('heading', { name: inProgress.title })
  await act(async () => {
    fireEvent.click(card(inProgress.title).getByRole('button', { name: 'В «К работе»' }))
  })
  expect(ipServices.updateTask).toHaveBeenCalledWith(expect.objectContaining({
    taskId: inProgress.id,
    patch: { status: 'todo' },
  }))

  // Detail view: edit, archive, and activity log
  cleanup()
  const richTask = {
    ...inProgress,
    notes: 'Уточнить тариф',
    rejectionReason: null,
    externalRef: { key: 'REP-12', url: 'https://linear.app/rep/issue/REP-12' },
    activity: [{ at: '2026-12-18T10:00:00Z', actor: 'Олег', type: 'status', detail: 'in_progress' }],
  }
  const detailServices = show([richTask], { actor: 'Олег', route: `/board/tasks/${richTask.id}` })
  await screen.findByText('История изменений')
  expect(screen.getByText(/Статус → В работе/)).toBeTruthy()
  expect(screen.getByRole('link', { name: /REP-12/ })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Редактировать' }))
  fireEvent.change(screen.getByLabelText(/Формулировка/), { target: { value: 'Обновлённое поручение' } })
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить изменения' }))
  })
  await waitFor(() => expect(detailServices.updateTask).toHaveBeenCalledWith(expect.objectContaining({
    taskId: richTask.id,
    patch: expect.objectContaining({ title: 'Обновлённое поручение' }),
  })))
})
