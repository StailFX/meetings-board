/** @jest-environment jsdom */
import { act, createElement } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import Screen, { type BoardContext } from '../src/Screen'
import type { Task } from '../src/board'
import { tasks } from './tasks'

type Services = NonNullable<BoardContext['services']>
const initial: Task = { ...tasks[0], notes: 'Исходная заметка' }
const detail = '/board/tasks/' + initial.id

function mountBoard(route: string, services: Services) {
  function view(path: string) {
    return createElement(Screen, {
      context: { basePath: '/', actor: initial.assignee ?? undefined, services, route: path },
    })
  }
  const { rerender } = render(view(route))
  return (path: string) => rerender(view(path))
}

async function editTitle() {
  fireEvent.click(await screen.findByRole('button', { name: 'Редактировать' }))
  fireEvent.change(screen.getByLabelText(/Формулировка/), { target: { value: 'Новый заголовок' } })
}

function save() {
  fireEvent.click(screen.getByRole('button', { name: 'Сохранить изменения' }))
}

test('saving a title edit preserves a concurrent note change', async () => {
  let live = initial
  let notify!: () => void
  mountBoard(detail, {
    listTasks: async () => [live],
    getTask: async () => live,
    subscribe: (_entity, cb) => {
      notify = () => cb({ id: live.id, revision: live.revision })
      return () => {}
    },
    updateTask: async ({ expectedRevision, patch }) => {
      if (expectedRevision !== live.revision) throw new Error('Поручение уже изменилось')
      live = { ...live, ...patch, revision: live.revision + 1 }
      return live
    },
  })
  await editTitle()
  live = { ...initial, revision: initial.revision + 1, notes: 'Заметка из другой вкладки' }
  await act(async () => notify())
  await act(async () => save())
  expect(live.notes).toBe('Заметка из другой вкладки')
  fireEvent.click(screen.getByRole('button', { name: 'Отмена' }))
  await editTitle()
  await act(async () => save())
  expect(screen.getByRole('heading', { name: 'Новый заголовок' })).toBeTruthy()
  expect(screen.getByText('Заметка из другой вкладки')).toBeTruthy()
})

test('returning to the board during a save preserves the other cards', async () => {
  let finish!: () => void
  let live = initial
  const go = mountBoard(detail, {
    listTasks: async () => [live, tasks[1]],
    getTask: async () => live,
    updateTask: async ({ patch }) => {
      await new Promise<void>(resolve => { finish = resolve })
      live = { ...live, ...patch, revision: live.revision + 1 }
      return live
    },
  })
  await editTitle()
  save()
  await act(async () => go('/board'))
  expect(screen.queryByRole('heading', { name: tasks[1].title })).toBeTruthy()
  await act(async () => finish())
  expect(screen.getByRole('heading', { name: 'Новый заголовок' })).toBeTruthy()
  expect(screen.queryByRole('heading', { name: tasks[1].title })).toBeTruthy()
})

test('a failed creation preserves a notification for a different task', async () => {
  let fail!: (error: Error) => void
  let notify!: () => void
  let live = initial
  mountBoard('/board', {
    listTasks: async () => [live],
    getTask: async () => live,
    updateTask: async () => live,
    createTask: () => new Promise<Task>((_, reject) => { fail = reject }),
    subscribe: (_entity, cb) => {
      notify = () => cb({ id: live.id, revision: live.revision })
      return () => {}
    },
  })
  await screen.findByText(initial.title)
  fireEvent.click(screen.getByRole('button', { name: '+ Поручение' }))
  const dialog = within(screen.getByRole('dialog'))
  fireEvent.change(dialog.getByLabelText(/Формулировка/), { target: { value: 'Новое поручение' } })
  fireEvent.click(dialog.getByRole('button', { name: 'Создать поручение' }))
  live = { ...initial, revision: initial.revision + 1, title: 'Переименовано в другой вкладке' }
  await act(async () => notify())
  await act(async () => fail(new Error('Ошибка сохранения')))
  expect(screen.getByRole('alert').textContent).toContain('Ошибка сохранения')
  expect(dialog.getByLabelText<HTMLInputElement>(/Формулировка/).value).toBe('Новое поручение')
  fireEvent.click(dialog.getByRole('button', { name: 'Отмена' }))
  expect(screen.getByRole('heading', { name: live.title })).toBeTruthy()
})

test('a concurrent title edit is visible as a conflict and leaves the draft available', async () => {
  let live = initial
  let notify!: () => void
  const updateTask = jest.fn()
  mountBoard(detail, {
    listTasks: async () => [live], getTask: async () => live, updateTask,
    subscribe: (_entity, cb) => {
      notify = () => cb({ id: live.id, revision: live.revision })
      return () => {}
    },
  })
  await editTitle()
  live = { ...live, revision: 2, title: 'Версия коллеги' }
  await act(async () => notify())
  expect(screen.getByRole('button', { name: 'Сохранить изменения' }).getAttribute('aria-disabled')).toBe('true')
  fireEvent.submit(screen.getByRole('form', { name: 'Редактирование поручения' }))
  expect(updateTask).not.toHaveBeenCalled()
  expect(screen.getByRole('alert').textContent).toMatch(/изменилось/)
  expect(screen.getByLabelText<HTMLInputElement>(/Формулировка/).value).toBe('Новый заголовок')
  fireEvent.click(screen.getByRole('button', { name: 'Отмена' }))
  expect(screen.getByRole('heading', { name: 'Версия коллеги' })).toBeTruthy()
})
