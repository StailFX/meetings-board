/** @jest-environment jsdom */
import { act, fireEvent, screen, within } from '@testing-library/react'
import type { BoardServices, Task } from '../src/board'
import type { BrojsVirtualModule } from '../src/brojsRuntime'
import entry, { mount, unmount } from '../src/entry'
import * as stand from '../src/standBoard'
import { tasks } from './tasks'

const task = tasks[0]
const route = '/board/tasks/t1'
const copy = { name: 'Скопировать для трекера' }

function services(): BoardServices {
  return {
    listTasks: async () => [task],
    getTask: async id => id === task.id ? task : null,
    updateTask: jest.fn(),
  }
}

function container() {
  const element = document.createElement('div')
  document.body.append(element)
  return element
}

afterEach(() => {
  act(unmount)
  document.body.replaceChildren()
  sessionStorage.clear()
  history.replaceState(null, '', '/')
  Reflect.deleteProperty(window, 'System')
})

test.each([
  { flag: false, search: '', enabled: false },
  { flag: false, search: '?ff_trackerCopy=1', enabled: true },
  { flag: true, search: '?ff_trackerCopy=0', enabled: false },
  { flag: false, search: '?ff_trackerCopy=0', override: true, enabled: true },
])('embedded task actions respect tracker settings %j', async ({ flag, search, override, enabled }) => {
  history.replaceState(null, '', '/' + search)
  const navigate = jest.fn()
  const host = container()
  let handle: { unmount(): void }
  await act(async () => {
    handle = mount(host, {
      embedded: true, route, actor: 'Анна', basePath: '/les', services: services(), navigate,
      flags: { trackerCopy: flag }, trackerCopyEnabled: override,
    })
  })
  try {
    expect(screen.queryByRole('main')).toBeNull()
    const board = within(screen.getByRole('region', { name: 'Доска поручений' }))
    expect(Boolean(board.queryByRole('button', copy))).toBe(enabled)
    expect(board.getByRole('combobox', { name: `Статус поручения: ${task.title}` })).toBeTruthy()
    const source = board.getByRole('link', { name: 'К цитате' })
    expect(source.getAttribute('href')).toBe('/les/sources/m1/segments/t1-s')
    fireEvent.click(source)
    expect(navigate).toHaveBeenCalledWith('/sources/m1/segments/t1-s')
  } finally {
    act(() => handle.unmount())
  }
  expect(screen.queryByRole('heading', { name: task.title })).toBeNull()
})

test('standalone loading, role changes and navigation leave the embedded board mounted', async () => {
  const board = await import('../src/entry')
  // RemoteSlot rejects incompatible exports before it can call mount.
  expect(board).toMatchObject({ contractVersion: 1, mount: expect.any(Function) })
  const remote = container()
  const standalone = container()
  let finish!: (result: Task[]) => void
  const listing = new Promise<Task[]>(resolve => { finish = resolve })
  jest.spyOn(stand, 'createStandBoard').mockReturnValue({ ...services(), listTasks: () => listing })
  let handle: { unmount(): void }
  await act(async () => {
    handle = board.mount(remote, { basePath: '/', embedded: true, services: services() })
    mount(entry.default, standalone)
  })
  try {
    const main = within(screen.getByRole('main'))
    expect(main.getByRole('link', { name: 'Реплика' }).getAttribute('href')).toBe('/')
    expect(main.getByRole('status').textContent).toContain('Загружаем поручения')
    await act(async () => finish([task]))
    expect(main.getByRole('combobox', { name: `Статус поручения: ${task.title}` })).toBeTruthy()
    fireEvent.click(main.getByRole('combobox', { name: 'Участник' }))
    fireEvent.click(screen.getByRole('option', { name: 'Олег' }))
    expect(main.queryByRole('combobox', { name: `Статус поручения: ${task.title}` })).toBeNull()
    await act(async () => {
      history.replaceState(null, '', '/#' + route)
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })
    expect(main.getByRole('button', copy)).toBeTruthy()
    act(unmount)
    expect(screen.queryByRole('main')).toBeNull()
    expect(within(remote).getByRole('heading', { name: task.title })).toBeTruthy()
    await act(async () => mount(entry.default, standalone))
    expect(screen.getByRole('combobox', { name: 'Участник' }).textContent).toContain('Олег')
  } finally {
    act(() => handle.unmount())
  }
  expect(screen.getByRole('main')).toBeTruthy()
})

test('only the current standalone mount applies late BroJS navigation, API and tracker settings', async () => {
  history.replaceState(null, '', '/#' + route)
  let finish!: (config: BrojsVirtualModule) => void
  const delayed = new Promise<BrojsVirtualModule>(resolve => { finish = resolve })
  const current: BrojsVirtualModule = {
    getConfigValue: () => '/proxy-api',
    getFeatureValue: () => false,
    getNavigationValue: () => '/meetings-intake',
  }
  const load = jest.fn(async () => current).mockReturnValueOnce(delayed)
  Object.assign(window, { System: { import: load } })
  const adapter = jest.spyOn(stand, 'createStandBoard').mockReturnValue(services())
  const first = container()
  const second = container()
  await act(async () => mount(entry.default, first))
  expect(within(first).getByRole('button', copy)).toBeTruthy()
  await act(async () => mount(entry.default, second))
  expect(within(first).queryByRole('button', copy)).toBeNull()
  expect(within(second).getByRole('heading', { name: task.title })).toBeTruthy()
  expect(adapter).toHaveBeenCalledWith(expect.any(Function), '/proxy-api')
  expect(within(second).queryByRole('button', copy)).toBeNull()
  await act(async () => finish({ getFeatureValue: () => true, getNavigationValue: () => '/old' }))
  expect(screen.getByRole('link', { name: 'Реплика' }).getAttribute('href')).toBe('/meetings-intake')
  expect(screen.queryByRole('button', copy)).toBeNull()
})
