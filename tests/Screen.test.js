/** @jest-environment jsdom */
const { createElement, act } = require('react')
const { fireEvent, render, screen, within } = require('@testing-library/react')
const { randomUUID } = require('node:crypto')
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

afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
  delete navigator.clipboard
})

test('another assignee cannot see acceptance or work status controls', async () => {
  show([pending, inProgress], { actor: 'Редактор' })
  await screen.findByRole('heading', { name: pending.title })
  expect(card(pending.title).queryByRole('button', { name: /Беру в работу|Отклонить/ })).toBeNull()
  expect(card(inProgress.title).queryByRole('button', { name: 'Завершить' })).toBeNull()
})

test('the assignee can respond to a pending card while work status controls stay hidden on pending and rejected cards', async () => {
  const rejected = { ...samples[2], assignmentState: 'rejected', status: 'in_progress' }
  show([pending, rejected])
  await screen.findByRole('heading', { name: rejected.title })
  expect(card(pending.title).getByRole('button', { name: 'Беру в работу' })).toBeTruthy()
  expect(card(pending.title).queryByRole('button', { name: 'Начать' })).toBeNull()
  expect(card(rejected.title).queryByRole('button', { name: /Начать|Завершить|Вернуть в работу/ })).toBeNull()
})

test('meeting and assignee filters combine and reset from an empty result', async () => {
  show([pending, inProgress, samples[2]])
  await screen.findByRole('heading', { name: pending.title })
  fireEvent.change(screen.getByRole('combobox', { name: 'Встреча' }), { target: { value: 'm1' } })
  expect(screen.queryByRole('heading', { name: inProgress.title })).toBeNull()
  fireEvent.change(screen.getByRole('combobox', { name: 'Исполнитель' }), { target: { value: 'Олег' } })
  expect(screen.queryByRole('heading', { name: pending.title })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Сбросить фильтры' }))
  expect(screen.getByRole('heading', { name: pending.title })).toBeTruthy()
  expect(screen.getByRole('heading', { name: inProgress.title })).toBeTruthy()
})

test('overdue badge compares against the local day when the shell omits the date', async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 12, 0, 15) })
  const yesterday = { ...inProgress, dueDate: '2026-12-11' }
  const today = { ...samples[2], dueDate: '2026-12-12' }
  show([yesterday, today])
  await screen.findByRole('heading', { name: yesterday.title })
  expect(card(yesterday.title).getByText('Просрочено')).toBeTruthy()
  expect(card(today.title).queryByText('Просрочено')).toBeNull()
})

test('an explicit date from the shell takes precedence over the local day', async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 12, 0, 15) })
  show([{ ...inProgress, dueDate: '2026-12-11' }], { asOfDate: '2026-12-11' })
  await screen.findByRole('heading', { name: inProgress.title })
  expect(screen.queryByText('Просрочено')).toBeNull()
})

test('copy sends tracker-ready text with the prefixed source URL to the clipboard', async () => {
  const writeText = jest.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  show([inProgress], { basePath: '/team/' })
  const copy = await screen.findByRole('button', { name: 'Скопировать для трекера' })
  fireEvent.click(copy)
  expect(await screen.findByRole('status')).toHaveProperty('textContent', 'Текст для трекера скопирован.')
  expect(writeText).toHaveBeenCalledWith([
    'Проверить договор', 'Встреча: Договор', 'Исполнитель: Олег', 'Срок: 2026-12-10',
    'Статус: В работе', 'Источник: http://localhost/team/sources/m2/segments/t2-s',
  ].join('\n'))
})

test('tracker text remains selectable if copying is blocked', async () => {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true, value: { writeText: jest.fn().mockRejectedValue(new Error('Clipboard blocked')) },
  })
  show([inProgress])
  fireEvent.click(await screen.findByRole('button', { name: 'Скопировать для трекера' }))
  expect((await screen.findByRole('textbox', { name: 'Текст для трекера' })).value).toContain(inProgress.title)
})

test('the assigned user can reopen a completed card', async () => {
  const done = { ...samples[4] }
  if (!crypto.randomUUID) Object.defineProperty(crypto, 'randomUUID', { value: randomUUID })
  show([done], { actor: 'Олег' })
  fireEvent.click(await screen.findByRole('button', { name: 'Вернуть в работу' }))
  const column = within(screen.getByRole('region', { name: 'В работе' }))
  expect(await column.findByRole('heading', { name: done.title })).toBeTruthy()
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
