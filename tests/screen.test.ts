/** @jest-environment jsdom */
import { configureStore } from '@reduxjs/toolkit'
import { createElement, act } from 'react'
import { Provider } from 'react-redux'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import Screen, { type BoardContext } from '../src/Screen'
import type { Task, TaskCommand, TaskChange, TaskCreateCommand } from '../src/board'
import { resolveTheme, boardTheme } from '../src/theme'
import { tasks as samples } from './tasks'

const pending: Task = { ...samples[0], assignmentState: 'pending', meetingTitle: 'Смета' }
const inProgress = { ...samples[1], meetingTitle: 'Договор' }

type Services = NonNullable<BoardContext['services']>
type Role = NonNullable<BoardContext['auth']>['role']

function show(input: Task[], context: Partial<BoardContext> = {}, serviceOverrides: Partial<Services> = {}) {
  let tasks = input.map(task => ({ ...task }))
  const services = {
    listTasks: async () => tasks,
    getTask: async (id: string) => tasks.find(task => task.id === id),
    updateTask: jest.fn(async ({ taskId, patch, expectedRevision }: TaskCommand) => {
      const task = tasks.find(item => item.id === taskId)
      if (!task) throw new Error('Unknown task')
      if (task.revision !== expectedRevision) throw new Error('Stale revision')
      // A server write cannot mutate the objects already rendered by React.
      const saved = { ...task, ...patch, revision: task.revision + 1 }
      tasks = tasks.map(item => item.id === taskId ? saved : item)
      return saved
    }),
    ...serviceOverrides,
  }
  const rendered = render(createElement(Screen, { context: { basePath: '/', actor: 'Анна', services, ...context } }))
  return Object.assign(services, { rerender: rendered.rerender, container: rendered.container })
}

function card(title: string) {
  const article = screen.getAllByRole('article').find(item => within(item).queryByRole('heading', { name: title }))
  if (!article) throw new Error(`Missing card for ${title}`)
  return within(article)
}

function lane(label: string) {
  return within(screen.getByRole('region', { name: label }))
}

afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
  Reflect.deleteProperty(navigator, 'clipboard')
})

test('another assignee cannot see acceptance or work status controls', async () => {
  show([pending, inProgress], { actor: 'Редактор' })
  await screen.findByRole('heading', { name: pending.title })
  expect(card(pending.title).queryByRole('button', { name: /Принять поручение|Отклонить/ })).toBeNull()
  expect(card(inProgress.title).queryByRole('combobox', { name: /Статус поручения/ })).toBeNull()
})

test('the assignee can respond to a pending card while work status controls stay hidden on pending and rejected cards', async () => {
  const rejected: Task = { ...samples[2], assignmentState: 'rejected', status: 'in_progress' }
  show([pending, rejected])
  await screen.findByRole('heading', { name: rejected.title })
  expect(card(pending.title).getByRole('button', { name: 'Принять поручение' })).toBeTruthy()
  expect(card(pending.title).queryByRole('combobox', { name: /Статус поручения/ })).toBeNull()
  expect(card(rejected.title).queryByRole('combobox', { name: /Статус поручения/ })).toBeNull()
})

test('pending cards offer both responses and navigate to the source from the queue', async () => {
  const navigate = jest.fn()
  show([pending], { navigate, basePath: '/les' })
  const queue = await screen.findByRole('region', { name: 'Ожидают ответа' })
  expect(within(queue).getByRole('heading', { name: 'Ожидают ответа 1' })).toBeTruthy()
  expect(within(queue).queryByText('Ожидает принятия')).toBeNull()
  const actions = card(pending.title)
  const quote = actions.getByRole('link', { name: 'К цитате' })
  expect(actions.getByRole('button', { name: 'Принять поручение' })).toBeTruthy()
  expect(actions.getByRole('button', { name: 'Отклонить' })).toBeTruthy()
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
  const today: Task = { ...samples[2], dueDate: '2026-12-12', assignmentState: 'accepted' }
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

test('copy sends the quoted evidence and encoded revision to the clipboard, then clears the confirmation', async () => {
  jest.useFakeTimers()
  const writeText = jest.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  show([{
    ...inProgress, quote: 'Проверю сегодня',
    source: { meetingId: 'm/2', segmentId: 'a 1', sourceRevisionId: 'rev/7' },
  }], { route: '/board/tasks/t2' })
  fireEvent.click(await screen.findByRole('button', { name: 'Скопировать для трекера' }))
  await screen.findByRole('button', { name: 'Скопировано' })
  expect(writeText).toHaveBeenCalledTimes(1)
  expect(writeText).toHaveBeenCalledWith(expect.stringContaining('«Проверю сегодня»'))
  expect(writeText).toHaveBeenCalledWith(expect.stringContaining('/sources/m%2F2/segments/a%201?revisionId=rev%2F7'))
  expect(screen.queryByRole('textbox', { name: 'Текст для трекера' })).toBeNull()
  act(() => jest.advanceTimersByTime(2000))
  expect(screen.getByRole('button', { name: 'Скопировать для трекера' })).toBeTruthy()
})

test('tracker text remains selectable if copying is blocked', async () => {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true, value: { writeText: jest.fn().mockRejectedValue(new Error('Clipboard blocked')) },
  })
  show([inProgress], { route: `/board/tasks/${inProgress.id}` })
  fireEvent.click(await screen.findByRole('button', { name: 'Скопировать для трекера' }))
  const fallback = await screen.findByRole<HTMLTextAreaElement>('textbox', { name: 'Текст для трекера' })
  expect(fallback.value).toContain('Источник: /sources/m2/segments/t2-s')
  fallback.focus()
  expect([fallback.selectionStart, fallback.selectionEnd]).toEqual([0, fallback.value.length])
  expect(screen.queryByRole('button', { name: 'Скопировано' })).toBeNull()
})

test('the assigned user can reopen a completed card', async () => {
  const done = { ...samples[4] }
  const services = show([done], { actor: 'Олег' })
  fireEvent.click(await screen.findByRole('combobox', { name: /Статус поручения/ }))
  expect(screen.queryByRole('option', { name: 'К работе' })).toBeNull()
  fireEvent.click(screen.getByRole('option', { name: 'В работе' }))
  expect(await lane('В работе').findByRole('heading', { name: done.title })).toBeTruthy()
  expect(services.updateTask).toHaveBeenCalledWith(expect.objectContaining({
    taskId: done.id, expectedRevision: 1, patch: { status: 'in_progress' },
  }))
  expect(await screen.findByText('Поручение возвращено в работу')).toBeTruthy()
})

test('host cancellation disconnects the board and ignores a late read', async () => {
  const controller = new AbortController()
  const unsubscribe = jest.fn()
  let resolve: (tasks: Task[]) => void
  const listTasks = jest.fn(() => new Promise<Task[]>(onResolve => { resolve = onResolve }))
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
  expect(screen.getByText('Поручений с такими фильтрами нет.')).toBeTruthy()
  expect(screen.queryByRole('heading', { name: pending.title })).toBeNull()
  expect(screen.queryByRole('heading', { name: inProgress.title })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Сбросить фильтры' }))
  expect(screen.queryByText('Поручений с такими фильтрами нет.')).toBeNull()
  expect(screen.getByRole('heading', { name: inProgress.title })).toBeTruthy()
  expect(screen.getByRole('heading', { name: pending.title })).toBeTruthy()
})

// IDs from auth_me_sample.json, kept local so CI can run the board independently.
const user = { id: '5b0e7c1e-2f43-4d55-9a51-0d8f3c2b9a11' }
const otherId = '9d1c3a7e-55b2-4c3f-8b0a-6e2f1d4c7b90'

test.each<[Role, string | undefined, boolean, boolean]>([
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
  const services = show(tasks, { auth: { role, user }, embedded: true })
  await screen.findByRole('heading', { name: pending.title })
  const waiting = card(pending.title)
  expect(Boolean(waiting.queryByRole('button', { name: 'Принять поручение' }))).toBe(respond)
  expect(Boolean(waiting.queryByRole('button', { name: 'Отклонить' }))).toBe(respond)
  expect(waiting.queryByRole('combobox', { name: /Статус поручения/ })).toBeNull()
  expect(Boolean(card(inProgress.title).queryByRole('combobox', { name: /Статус поручения/ }))).toBe(changeStatus)
  for (const task of tasks) {
    const article = screen.getByRole('heading', { name: task.title }).closest('article')
    expect(article?.draggable).toBe(task === tasks[1] && changeStatus)
    if (!article?.draggable) {
      fireEvent.drop(screen.getByRole('region', { name: 'Готово' }), { dataTransfer: { getData: () => task.id } })
      expect(services.updateTask).not.toHaveBeenCalled()
    }
  }
})

function mockDirectory(members: { id: string; role: Role; name: string }[]) {
  const request = jest.fn(async () => ({ ok: true, json: async () => ({ members }) }))
  Object.assign(global, { fetch: request })
  return request
}

const originalFetch = Object.getOwnPropertyDescriptor(global, 'fetch')
afterEach(() => {
  if (originalFetch) Object.defineProperty(global, 'fetch', originalFetch)
  else Reflect.deleteProperty(global, 'fetch')
})

test.each<Role>(['owner', 'lead'])('%s explicitly binds a pending task by team id', async role => {
  mockDirectory([
    { id: 'guest', role: 'viewer', name: 'Гость' },
    { id: otherId, role: 'member', name: 'Олег' },
  ])
  const services = show([{ ...pending }], { route: `/board/tasks/${pending.id}`, auth: { role, user }, apiBaseUrl: '/api' })
  fireEvent.click(await screen.findByRole('button', { name: 'Назначить исполнителя' }))
  expect(screen.queryByText(/Подтверждает/)).toBeNull()
  expect(screen.getByText(/не привязан/)).toBeTruthy()
  const select = await screen.findByRole('combobox', { name: 'Новый исполнитель' })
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
  mockDirectory([
    { id: 'u-1', role: 'member', name: 'Олег' },
    { id: 'u-2', role: 'lead', name: 'Олег' },
    { id: 'u-long', role: 'owner', name: longName },
    { id: 'u-viewer', role: 'viewer', name: 'Наблюдатель' },
  ])
  const services = show([{ ...pending }], { route: `/board/tasks/${pending.id}`, auth: { role: 'owner', user }, apiBaseUrl: '/api' })
  fireEvent.click(await screen.findByRole('button', { name: 'Назначить исполнителя' }))
  const select = await screen.findByRole('combobox', { name: 'Новый исполнитель' })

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

test('assignment select respects disabled state while a status update is in flight', async () => {
  mockDirectory([
    { id: otherId, role: 'member', name: 'Олег' },
  ])
  let finishUpdate: (result: unknown) => void
  const updateTask = jest.fn(() => new Promise(resolve => { finishUpdate = resolve }))
  show([samples[0]], { route: `/board/tasks/${pending.id}`, auth: { role: 'owner', user }, apiBaseUrl: '/api' }, { updateTask })

  await screen.findByRole('heading', { name: pending.title })
  fireEvent.click(card(pending.title).getByRole('button', { name: 'Назначить исполнителя' }))
  const select = await screen.findByRole('combobox', { name: 'Новый исполнитель' })
  expect(select.getAttribute('tabindex')).toBe('0')

  fireEvent.click(screen.getByRole('combobox', { name: /Статус поручения/ }))
  fireEvent.click(screen.getByRole('option', { name: 'Готово' }))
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
  mockDirectory([{ id: user.id, role: 'lead', name: 'Ольга' }]).mockRejectedValueOnce(new Error('timeout'))
  const services = show([{ ...pending, assignmentState: 'rejected', assigneeUserId: otherId }],
    { route: `/board/tasks/${pending.id}`, auth: { role: 'lead', user } })
  fireEvent.click(await screen.findByRole('button', { name: 'Переназначить' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Повторить' }))
  await screen.findByRole('combobox', { name: 'Новый исполнитель' })
  fireEvent.click(screen.getByRole('button', { name: 'Отмена' }))
  expect(services.updateTask).not.toHaveBeenCalled()
})

test.each<Role>(['viewer', 'member'])('%s cannot reassign an unbound task', async role => {
  show([pending], { route: `/board/tasks/${pending.id}`, auth: { role, user } })
  await screen.findByRole('heading', { name: pending.title })
  expect(screen.queryByText(/Подтверждает/)).toBeNull()
  expect(screen.queryByRole('button', { name: /Переназначить|Назначить исполнителя/ })).toBeNull()
})

test('standalone board shows login link on 401 and generic retry on 500', async () => {
  const unauthError = Object.assign(new Error('Требуется вход'), { status: 401 })
  const serverError = Object.assign(new Error('Internal Server Error'), { status: 500 })
  const listTasks = jest.fn()
    .mockRejectedValueOnce(unauthError)
    .mockRejectedValueOnce(serverError)
  show([], {}, { listTasks })

  const unauthAlert = await screen.findByRole('alert')
  expect(unauthAlert.textContent).toContain('Войдите в команду, чтобы увидеть поручения.')
  expect(screen.getByRole('link', { name: 'Войти' }).getAttribute('href')).toBe('/login')
  const retry = screen.getByRole('button', { name: 'Повторить' })
  expect(retry).toBeTruthy()

  fireEvent.click(retry)
  await waitFor(() => {
    expect(screen.getByRole('alert').textContent).toContain('Не удалось загрузить поручения.')
  })
  expect(screen.queryByRole('link', { name: 'Войти' })).toBeNull()
  expect(screen.getByRole('button', { name: 'Повторить' })).toBeTruthy()
})

test('treats assignee names case-insensitively for pending actions and assignee filter', async () => {
  const upperPending = { ...pending, id: 't-upper', title: 'Согласовать оплату', assignee: 'АННА' }
  const lowerAccepted: Task = { ...samples[2], id: 't-mixed', title: 'Отправить смету', assignee: 'Анна', assignmentState: 'accepted' }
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
  show([], {}, { listTasks })
  await screen.findByRole('heading', { name: pending.title })
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('focus'))
  })
  expect(listTasks).toHaveBeenCalledTimes(2)
})

test('superseded slow focus read does not block a later focus refresh', async () => {
  let listener: ((change?: TaskChange) => void) | undefined
  let resolveSlow: (tasks: Task[]) => void
  const listTasks = jest.fn<Promise<readonly Task[]>, Parameters<Services['listTasks']>>()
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
  let listener: ((change?: TaskChange) => void) | undefined
  let resolvePostSaveReload: (tasks: Task[]) => void
  const accepted: Task = { ...pending, assignmentState: 'accepted', revision: 2 }
  const externalUpdated = { ...inProgress, title: 'Изменено в другой вкладке', revision: 2 }
  const listTasks = jest.fn<Promise<readonly Task[]>, Parameters<Services['listTasks']>>()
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

test('manual creation closes the dialog and renders the created task on the board', async () => {
  const tasksList: Task[] = [{ ...pending }]
  const createTask = jest.fn(async (cmd: TaskCreateCommand): Promise<Task> => {
    const created: Task = {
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
    }
    tasksList.push(created)
    return created
  })
  show([], {}, { listTasks: async () => [...tasksList], createTask })
  await screen.findByRole('heading', { name: pending.title })
  fireEvent.click(screen.getByRole('button', { name: '+ Поручение' }))
  const dialog = screen.getByRole('dialog')
  fireEvent.change(within(dialog).getByLabelText(/Формулировка/), { target: { value: 'Согласовать договор' } })
  await act(async () => {
    fireEvent.click(within(dialog).getByRole('button', { name: 'Создать поручение' }))
  })
  expect(createTask).toHaveBeenCalledWith(expect.objectContaining({ title: 'Согласовать договор' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(await lane('К работе').findByRole('heading', { name: 'Согласовать договор' })).toBeTruthy()
  expect(screen.getByText('Поручение создано')).toBeTruthy()
})

test('declining a task includes the reason, closes the dialog and moves the task to rejected', async () => {
  const services = show([pending])
  await screen.findByRole('heading', { name: pending.title })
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
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(await lane('Отклонённые назначения').findByRole('heading', { name: pending.title })).toBeTruthy()
})

test('task details show activity and tracker links and allow editing the title', async () => {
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
  expect(screen.queryByRole('button', { name: 'В архив' })).toBeNull()
  expect(screen.queryByRole('combobox', { name: /Статус поручения/ })).toBeNull()
  expect(screen.queryByRole('link', { name: /REP-12/ })).toBeNull()
  expect(screen.queryByText('Исполнитель')).toBeNull()
  fireEvent.change(screen.getByLabelText(/Формулировка/), { target: { value: 'Обновлённое поручение' } })
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить изменения' }))
  })
  await waitFor(() => expect(detailServices.updateTask).toHaveBeenCalledWith(expect.objectContaining({
    taskId: richTask.id,
    patch: { title: 'Обновлённое поручение' },
  })))
  expect(screen.queryByRole('form', { name: 'Редактирование поручения' })).toBeNull()
  expect(await screen.findByRole('heading', { name: 'Обновлённое поручение' })).toBeTruthy()
})


test('the archive filter hides active tasks and reveals archived ones', async () => {
  const archived: Task = { ...samples[2], archived: true }
  show([pending, archived])
  await screen.findByRole('heading', { name: pending.title })
  expect(screen.queryByRole('heading', { name: archived.title })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Архив (1)' }))
  expect(screen.queryByRole('heading', { name: pending.title })).toBeNull()
  expect(screen.getByRole('heading', { name: archived.title })).toBeTruthy()
})

test('archiving requires confirmation and can be reversed from the task detail', async () => {
  const services = show([inProgress], { actor: 'Олег', route: `/board/tasks/${inProgress.id}` })
  fireEvent.click(await screen.findByRole('button', { name: 'В архив' }))
  expect(services.updateTask).not.toHaveBeenCalled()
  const dialog = within(screen.getByRole('alertdialog', { name: /Перенести.*в архив/ }))
  fireEvent.click(dialog.getByRole('button', { name: 'В архив' }))
  const restore = await screen.findByRole('button', { name: 'Восстановить из архива' })
  expect(services.updateTask).toHaveBeenCalledWith(expect.objectContaining({
    taskId: inProgress.id, patch: { archived: true },
  }))
  fireEvent.click(restore)
  await screen.findByRole('button', { name: 'В архив' })
  expect(services.updateTask).toHaveBeenCalledWith(expect.objectContaining({
    taskId: inProgress.id, expectedRevision: inProgress.revision + 1, patch: { archived: false },
  }))
})

function dragTo(label: string) {
  const article = screen.getByRole('article')
  const target = screen.getByRole('region', { name: label })
  const data = new Map<string, string>()
  const dataTransfer = { setData: data.set.bind(data), getData: data.get.bind(data) }
  fireEvent.dragStart(article, { dataTransfer })
  fireEvent.dragOver(target, { dataTransfer })
  fireEvent.drop(target, { dataTransfer })
  fireEvent.dragEnd(article, { dataTransfer })
}

describe.each(['select', 'drag'])('%s status changes', method => {
  test.each([
    ['todo', 'В работе', 'in_progress'],
    ['todo', 'Готово', 'done'],
    ['in_progress', 'К работе', 'todo'],
    ['in_progress', 'Готово', 'done'],
    ['done', 'В работе', 'in_progress'],
  ] as const)('%s → %s', async (status, label, next) => {
    const task = { ...samples[0], status, revision: 7, meetingTitle: 'Смета', notes: 'В деталях' }
    const services = show([task], { auth: { role: 'lead', user } })
    const article = await screen.findByRole('article')
    const view = within(article)
    expect(view.getByRole('link', { name: task.title })).toBeTruthy()
    expect(view.getByRole('link', { name: 'К цитате' })).toBeTruthy()
    expect(view.getByText('Смета')).toBeTruthy()
    expect(view.getByText('Анна')).toBeTruthy()
    expect(view.getByText(/11 декабря/)).toBeTruthy()
    expect(view.queryByText('В деталях')).toBeNull()
    expect(view.queryByRole('button', { name: /Назначить исполнителя/ })).toBeNull()
    if (method === 'drag') dragTo(label)
    else {
      fireEvent.keyDown(view.getByRole('combobox', { name: `Статус поручения: ${task.title}` }), { key: 'ArrowDown' })
      fireEvent.click(screen.getByRole('option', { name: label }))
    }
    await lane(label).findByRole('heading', { name: task.title })
    expect(services.updateTask).toHaveBeenCalledTimes(1)
    expect(services.updateTask).toHaveBeenCalledWith({
      taskId: task.id, expectedRevision: 7, requestId: expect.any(String), patch: { status: next },
    })
  })
})

test('drag cannot move a completed task straight to the backlog', async () => {
  const services = show([{ ...samples[0], status: 'done' }])
  await screen.findByRole('article')
  dragTo('К работе')
  expect(services.updateTask).not.toHaveBeenCalled()
})

test('a concurrent change refreshes the card without replaying the drop', async () => {
  const task = samples[0]
  const updateTask = jest.fn().mockRejectedValue(new Error('Изменилась версия'))
  const listTasks = jest.fn().mockResolvedValueOnce([task]).mockResolvedValue([{ ...task, revision: 2, status: 'in_progress' }])
  show([], {}, { updateTask, listTasks })
  await screen.findByRole('article')
  dragTo('Готово')
  await lane('В работе').findByRole('heading', { name: task.title })
  expect(screen.getByRole('alert').textContent).toContain('Изменилась версия')
  expect(updateTask).toHaveBeenCalledTimes(1)
})

test('saving locks both status controls on other cards until reload completes', async () => {
  let finish!: () => void
  const updateTask = jest.fn(() => new Promise<void>(resolve => { finish = resolve }))
  show([samples[0], { ...inProgress, assignee: 'Анна' }], {}, { updateTask })
  await screen.findByRole('heading', { name: inProgress.title })
  fireEvent.click(card(samples[0].title).getByRole('combobox'))
  fireEvent.click(screen.getByRole('option', { name: 'Готово' }))
  const other = card(inProgress.title).getByRole('combobox')
  expect(other.getAttribute('aria-disabled')).toBe('true')
  expect(other.closest('article')?.draggable).toBe(false)
  fireEvent.drop(screen.getByRole('region', { name: 'Готово' }), { dataTransfer: { getData: () => inProgress.id } })
  expect(updateTask).toHaveBeenCalledTimes(1)
  await act(async () => finish())
  expect(other.closest('article')?.draggable).toBe(true)
})

test('edit failure keeps the edit form open with entered text and surfaces the error', async () => {
  const updateTask = jest.fn().mockRejectedValue(Object.assign(new Error('Конфликт версий'), { status: 409 }))
  show([inProgress], { actor: 'Олег', route: `/board/tasks/${inProgress.id}` }, { updateTask })
  fireEvent.click(await screen.findByRole('button', { name: 'Редактировать' }))
  const titleInput = screen.getByLabelText<HTMLInputElement>(/Формулировка/)
  fireEvent.change(titleInput, { target: { value: 'Непотерянный текст правки' } })
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить изменения' }))
  })
  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(screen.getByRole('alert').textContent).toContain('Конфликт версий')
  expect(screen.getByRole('form', { name: 'Редактирование поручения' })).toBeTruthy()
  expect(screen.getByLabelText<HTMLInputElement>(/Формулировка/).value).toBe('Непотерянный текст правки')
})

test('reject failure keeps the dialog open with entered reason and surfaces the error', async () => {
  const updateTask = jest.fn().mockRejectedValue(Object.assign(new Error('Некорректная причина'), { status: 422 }))
  show([pending], {}, { updateTask })
  await screen.findByRole('heading', { name: pending.title })
  fireEvent.click(card(pending.title).getByRole('button', { name: 'Отклонить' }))
  const dialog = screen.getByRole('dialog')
  fireEvent.change(within(dialog).getByLabelText(/Причина/), { target: { value: 'Передано в соседний отдел' } })
  await act(async () => {
    fireEvent.click(within(dialog).getByRole('button', { name: 'Отклонить поручение' }))
  })
  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(screen.getByRole('alert').textContent).toContain('Некорректная причина')
  const stillOpen = screen.getByRole('dialog')
  expect(within(stillOpen).getByLabelText<HTMLTextAreaElement>(/Причина/).value).toBe('Передано в соседний отдел')
})

test('double-clicking create fires createTask once and suppresses redundant post-create reload', async () => {
  let listener: ((change?: TaskChange) => void) | undefined
  let resolveCreate!: (task: Task) => void
  const tasksList: Task[] = [{ ...pending }]
  const listTasks = jest.fn(async () => [...tasksList])
  const createTask = jest.fn((cmd: TaskCreateCommand) => new Promise<Task>(resolve => {
    resolveCreate = (created: Task) => {
      tasksList.push(created)
      listener?.()
      resolve(created)
    }
    void cmd
  }))
  show([], {}, {
    listTasks,
    createTask,
    subscribe: (_entity, cb) => {
      listener = cb
      return () => {}
    },
  })
  await screen.findByRole('heading', { name: pending.title })
  expect(listTasks).toHaveBeenCalledTimes(1)

  fireEvent.click(screen.getByRole('button', { name: '+ Поручение' }))
  const dialog = screen.getByRole('dialog')
  fireEvent.change(within(dialog).getByLabelText(/Формулировка/), { target: { value: 'Разовая задача' } })
  const submit = within(dialog).getByRole('button', { name: 'Создать поручение' })
  fireEvent.click(submit)
  fireEvent.click(submit)
  expect(createTask).toHaveBeenCalledTimes(1)

  await act(async () => {
    resolveCreate({
      id: 'manual-once',
      meetingId: 'manual',
      title: 'Разовая задача',
      assignee: 'Анна',
      status: 'todo',
      assignmentState: 'accepted',
      revision: 1,
    })
  })
  expect(listTasks).toHaveBeenCalledTimes(2)
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(await lane('К работе').findByRole('heading', { name: 'Разовая задача' })).toBeTruthy()
})

test('surfaces 403 write errors cleanly without mutating the task state', async () => {
  const forbidden = Object.assign(new Error('Недостаточно прав для изменения поручения.'), { status: 403 })
  const updateTask = jest.fn().mockRejectedValue(forbidden)
  show([{ ...inProgress }], { actor: 'Олег' }, { updateTask })
  await screen.findByRole('heading', { name: inProgress.title })
  fireEvent.click(card(inProgress.title).getByRole('combobox', { name: /Статус поручения/ }))
  await act(async () => {
    fireEvent.click(screen.getByRole('option', { name: 'Готово' }))
  })
  const alert = await screen.findByRole('alert')
  expect(alert.textContent).toContain('Недостаточно прав для изменения поручения.')
  expect(lane('В работе').getByRole('heading', { name: inProgress.title })).toBeTruthy()
})

test('validates external tracker URL scheme in edit form before saving', async () => {
  const services = show([inProgress], { actor: 'Олег', route: `/board/tasks/${inProgress.id}` })
  fireEvent.click(await screen.findByRole('button', { name: 'Редактировать' }))
  const urlInput = screen.getByLabelText<HTMLInputElement>(/Ссылка на внешний трекер/)
  fireEvent.change(urlInput, { target: { value: 'javascript:alert(1)' } })
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить изменения' }))
  })
  expect(services.updateTask).not.toHaveBeenCalled()
  expect(urlInput.getAttribute('aria-invalid')).toBe('true')
  expect(screen.getByText('Ссылка должна начинаться с http:// или https://')).toBeTruthy()

  fireEvent.change(urlInput, { target: { value: 'https://linear.app/rep/issue/REP-77' } })
  expect(screen.queryByText('Ссылка должна начинаться с http:// или https://')).toBeNull()
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить изменения' }))
  })
  await waitFor(() => expect(services.updateTask).toHaveBeenCalledWith(expect.objectContaining({
    taskId: inProgress.id,
    patch: expect.objectContaining({
      externalRef: { url: 'https://linear.app/rep/issue/REP-77' },
    }),
  })))
})

test('route transition to a missing or failing task ID never renders stale tasks[0]', async () => {
  const getTask = jest.fn<Promise<Task | null>, [string, AbortSignal?]>()
    .mockRejectedValueOnce(Object.assign(new Error('Server error'), { status: 500 }))
    .mockResolvedValueOnce(null)
  const services = show([pending, inProgress], { route: '/board' }, { getTask })
  await screen.findByRole('heading', { name: pending.title })

  services.rerender(createElement(Screen, {
    context: { basePath: '/', actor: 'Анна', route: '/board/tasks/broken-id', services },
  }))
  const alert = await screen.findByRole('alert')
  expect(alert.textContent).toContain('Не удалось загрузить поручения.')
  expect(screen.queryByRole('heading', { name: pending.title })).toBeNull()
  expect(screen.queryByRole('heading', { name: inProgress.title })).toBeNull()

  services.rerender(createElement(Screen, {
    context: { basePath: '/', actor: 'Анна', route: '/board/tasks/missing-id', services },
  }))
  expect(await screen.findByText('Поручение не найдено.')).toBeTruthy()
  expect(screen.queryByRole('heading', { name: pending.title })).toBeNull()
  expect(screen.queryByRole('heading', { name: inProgress.title })).toBeNull()
})

test('loading skeleton exposes role=status with aria-busy=true and detached warm cache ignores focus/visibility', async () => {
  let resolveTasks!: (items: Task[]) => void
  const listTasks = jest.fn(() => new Promise<Task[]>(resolve => { resolveTasks = resolve }))
  const services = show([], {}, { listTasks })
  const skeleton = screen.getByRole('status')
  expect(skeleton.getAttribute('aria-busy')).toBe('true')

  await act(async () => resolveTasks([pending]))
  await screen.findByRole('heading', { name: pending.title })
  expect(listTasks).toHaveBeenCalledTimes(1)

  const parent = services.container.parentNode!
  parent.removeChild(services.container)
  try {
    await act(async () => {
      window.dispatchEvent(new Event('focus'))
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(listTasks).toHaveBeenCalledTimes(1)
  } finally {
    parent.appendChild(services.container)
  }
})

test('create modal retries loading team assignees after transient failure and invokes onUnauthorized on 401', async () => {
  const fetchMock = jest.fn()
    .mockResolvedValueOnce({ ok: false, status: 500, json: async () => null })
    .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ detail: 'expired' }) })
    .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ members: [{ id: otherId, role: 'member', name: 'Олег' }] }) })
  Object.assign(global, { fetch: fetchMock })
  const onUnauthorized = jest.fn()
  const createTask = jest.fn(async (cmd: TaskCreateCommand): Promise<Task> => ({
    ...pending,
    id: 'created-team',
    title: cmd.title,
    assigneeUserId: cmd.assigneeUserId ?? null,
    assignee: cmd.assignee ?? null,
  }))
  show([pending], { auth: { role: 'lead', user, team: { id: 'team-1', name: 'Core' } }, apiBaseUrl: '/api', onUnauthorized }, { createTask })
  await screen.findByRole('heading', { name: pending.title })

  // Attempt 1: 500 -> transient error must not permanently cache []
  fireEvent.click(screen.getByRole('button', { name: '+ Поручение' }))
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
  fireEvent.click(screen.getByRole('button', { name: 'Отмена' }))

  // Attempt 2: 401 -> invokes onUnauthorized
  fireEvent.click(screen.getByRole('button', { name: '+ Поручение' }))
  await waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1))
  fireEvent.click(screen.getByRole('button', { name: 'Отмена' }))

  // The board behind the dialog has its own identically named filter.
  fireEvent.click(screen.getByRole('button', { name: '+ Поручение' }))
  const dialog = within(screen.getByRole('dialog'))
  fireEvent.click(await dialog.findByRole('combobox', { name: 'Исполнитель' }))
  fireEvent.click(screen.getByRole('option', { name: 'Олег' }))
  fireEvent.change(dialog.getByLabelText(/Формулировка/), { target: { value: '  Проверить акт  ' } })
  fireEvent.click(dialog.getByRole('button', { name: 'Создать поручение' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(createTask).toHaveBeenCalledTimes(1)
  expect(createTask).toHaveBeenCalledWith({
    title: 'Проверить акт', assignee: 'Олег', assigneeUserId: otherId, requestId: expect.stringMatching(/\S/),
  })
})

test('board filters work inside an unrelated Redux host without dispatching into it', async () => {
  const hostStore = configureStore({
    reducer: {
      shell: (state = { ready: true }) => state,
    },
  })
  const dispatch = jest.spyOn(hostStore, 'dispatch')
  const services: Services = {
    listTasks: async () => [pending, inProgress],
    getTask: async () => pending,
    updateTask: jest.fn(),
  }
  render(
    createElement(
      Provider,
      { store: hostStore, children: createElement(Screen, { context: { basePath: '/', actor: 'Анна', services } }) },
    ),
  )
  await screen.findByRole('heading', { name: inProgress.title })
  fireEvent.click(screen.getByRole('combobox', { name: 'Встреча' }))
  fireEvent.click(screen.getByRole('option', { name: 'Смета' }))
  expect(screen.queryByText(inProgress.title)).toBeNull()
  expect(screen.getByRole('heading', { name: pending.title })).toBeTruthy()
  expect(dispatch).not.toHaveBeenCalled()
})

test('unrelated host styling is ignored but a board override preserves the remaining design tokens', () => {
  const custom = { bg: '#abcdef' }
  expect(resolveTheme(custom).bg).toBe(boardTheme.bg)
  const themed = resolveTheme({ ...custom, pine: boardTheme.pine })
  expect(themed.bg).toBe('#abcdef')
  expect(themed.fonts.sans).toBe(boardTheme.fonts.sans)
  expect(resolveTheme().bg).toBe(boardTheme.bg)
})

test('saving task edit without changes closes the form without calling updateTask (no HTTP 422)', async () => {
  const { updateTask } = show([inProgress], { route: `/board/tasks/${inProgress.id}`, auth: { role: 'lead', user: { id: 'lead', name: 'Ведущий' } } })
  expect(await screen.findByRole('heading', { name: inProgress.title })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Редактировать' }))
  expect(screen.getByLabelText(/Формулировка/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Сохранить изменения' }))
  await waitFor(() => expect(screen.queryByLabelText(/Формулировка/)).toBeNull())
  expect(updateTask).not.toHaveBeenCalled()
})

test('createTask failure keeps the create modal open with entered title and displays the error', async () => {
  const createTask = jest.fn().mockRejectedValue(new Error('Некорректный срок'))
  const services: Services = {
    listTasks: async () => [inProgress],
    getTask: async () => inProgress,
    updateTask: jest.fn(),
    createTask,
  }
  render(createElement(Screen, { context: { basePath: '/', auth: { role: 'owner', user: { id: 'o1', name: 'Ольга' } }, services } }))
  expect(await screen.findByRole('heading', { name: inProgress.title })).toBeTruthy()

  fireEvent.click(screen.getByRole('button', { name: '+ Поручение' }))
  const titleInput = screen.getByLabelText(/Формулировка/) as HTMLInputElement
  fireEvent.change(titleInput, { target: { value: 'Проверить контракт API' } })
  fireEvent.click(screen.getByRole('button', { name: 'Создать поручение' }))

  expect((await screen.findByRole('alert')).textContent).toContain('Некорректный срок')
  expect((screen.getByLabelText(/Формулировка/) as HTMLInputElement).value).toBe('Проверить контракт API')
  expect(createTask).toHaveBeenCalledTimes(1)
})

test('switching team via rerender with a stable services reference clears Team A tasks immediately, reloads Team B, and discards stale Team A reads', async () => {
  const teamATask = { ...inProgress, id: 't-a', title: 'Секрет команды A' }
  const teamBTask = { ...inProgress, id: 't-b', title: 'Задача команды B' }
  let resolveLateA!: (list: readonly typeof teamATask[]) => void
  let resolveTeamB!: (list: readonly typeof teamBTask[]) => void
  let calls = 0
  const sharedServices: Services = {
    listTasks: jest.fn(() => {
      calls += 1
      if (calls === 1) return Promise.resolve([teamATask])
      if (calls === 2) return new Promise(r => { resolveLateA = r })
      return new Promise(r => { resolveTeamB = r })
    }),
    getTask: jest.fn(),
    updateTask: jest.fn(),
  }

  const view = render(createElement(Screen, {
    context: { basePath: '/', initialTasks: [teamATask], auth: { role: 'owner', user: { id: 'o1', name: 'Ольга' }, team: { id: 'team-a' } }, services: sharedServices },
  }))
  expect(await screen.findByRole('heading', { name: 'Секрет команды A' })).toBeTruthy()

  fireEvent(window, new Event('focus'))
  expect(calls).toBe(2)

  view.rerender(createElement(Screen, {
    context: { basePath: '/', initialTasks: [teamATask], auth: { role: 'owner', user: { id: 'o1', name: 'Ольга' }, team: { id: 'team-b' } }, services: sharedServices },
  }))
  // Zero-frame tenant isolation: Team A tasks vanish immediately and a fresh Team B read starts even with the same services object.
  expect(screen.queryByRole('heading', { name: 'Секрет команды A' })).toBeNull()
  expect(calls).toBe(3)

  act(() => { resolveTeamB([teamBTask]) })
  expect(await screen.findByRole('heading', { name: 'Задача команды B' })).toBeTruthy()
  expect(screen.queryByRole('heading', { name: 'Секрет команды A' })).toBeNull()

  act(() => { resolveLateA([{ ...teamATask, title: 'Поздний секрет команды A' }]) })
  await waitFor(() => expect(screen.getByRole('heading', { name: 'Задача команды B' })).toBeTruthy())
  expect(screen.queryByRole('heading', { name: 'Поздний секрет команды A' })).toBeNull()
})

test('editing a task shows conflict alert on live revision bump and sends baseTask revision before sync arrives', async () => {
  let taskState = { ...inProgress, id: 't-edit', revision: 1, notes: 'Исходная заметка' }
  let notifySync: (() => void) | undefined
  const updateTask = jest.fn(async () => ({ ...taskState, revision: 2 }))
  const services: Services = {
    listTasks: async () => [taskState],
    getTask: async () => taskState,
    updateTask,
    subscribe: (_entity, cb) => { notifySync = () => cb(undefined); return () => {} },
  }

  render(createElement(Screen, {
    context: { basePath: '/', route: '/board/tasks/t-edit', auth: { role: 'lead', user: { id: 'lead', name: 'Ведущий' } }, services },
  }))
  expect(await screen.findByRole('heading', { name: inProgress.title })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Редактировать' }))
  fireEvent.change(screen.getByLabelText(/Формулировка/), { target: { value: 'Новое название' } })

  // Before sync arrives, submitting sends baseTask.revision (1) and minimal patch { title }.
  fireEvent.click(screen.getByRole('button', { name: 'Сохранить изменения' }))
  await waitFor(() => expect(updateTask).toHaveBeenCalledTimes(1))
  expect(updateTask).toHaveBeenCalledWith(expect.objectContaining({
    taskId: 't-edit',
    expectedRevision: 1,
    patch: { title: 'Новое название' },
  }))

  // If another user bumps revision while edit form is open and sync arrives, UI blocks stale submit.
  fireEvent.click(await screen.findByRole('button', { name: 'Редактировать' }))
  taskState = { ...taskState, revision: 3, notes: 'Заметка другого участника' }
  await act(async () => { notifySync?.() })
  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Сохранить изменения' }).getAttribute('aria-disabled')).toBe('true')
})

test('switching team discards stale Team A mutation toast/reload and resets search filter', async () => {
  const teamATask = { ...inProgress, id: 't-a', title: 'Задача команды A' }
  const teamBTask = { ...inProgress, id: 't-b', title: 'Задача команды B' }
  let resolveMutA!: (t: typeof teamATask) => void
  const servicesA: Services = {
    listTasks: jest.fn(async () => [teamATask]),
    getTask: jest.fn(),
    updateTask: jest.fn(() => new Promise(r => { resolveMutA = r })),
  }
  const servicesB: Services = {
    listTasks: jest.fn(async () => [teamBTask]),
    getTask: jest.fn(),
    updateTask: jest.fn(),
  }

  const view = render(createElement(Screen, {
    context: { basePath: '/', auth: { role: 'owner', user: { id: 'o1', name: 'Ольга' }, team: { id: 'team-a' } }, services: servicesA },
  }))
  expect(await screen.findByRole('heading', { name: 'Задача команды A' })).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Поиск поручений'), { target: { value: 'команды A' } })
  fireEvent.click(screen.getByRole('combobox', { name: 'Статус поручения: Задача команды A' }))
  fireEvent.click(screen.getByRole('option', { name: 'Готово' }))

  view.rerender(createElement(Screen, {
    context: { basePath: '/', auth: { role: 'owner', user: { id: 'o1', name: 'Ольга' }, team: { id: 'team-b' } }, services: servicesB },
  }))
  expect(await screen.findByRole('heading', { name: 'Задача команды B' })).toBeTruthy()
  expect((screen.getByLabelText('Поиск поручений') as HTMLInputElement).value).toBe('')

  await act(async () => { resolveMutA({ ...teamATask, status: 'done', revision: 2 }) })
  expect(servicesB.listTasks).toHaveBeenCalledTimes(1)
  expect(screen.queryByText(/выполнено/i)).toBeNull()
})
