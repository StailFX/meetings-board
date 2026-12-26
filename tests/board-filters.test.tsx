/** @jest-environment jsdom */
import { fireEvent, render, screen, within } from '@testing-library/react'
import Screen from '../src/Screen'
import type { Task } from '../src/board'

function task(title: string, extra: Partial<Task>): Task {
  return {
    id: title, title, meetingId: 'm1', revision: 1, status: 'todo',
    assignmentState: 'accepted', assignee: 'Анна', assigneeUserId: 'me', ...extra,
  }
}

async function openBoard(tasks: Task[]) {
  const services = { listTasks: async () => tasks, getTask: jest.fn(), updateTask: jest.fn() }
  render(<Screen context={{
    services, actor: 'Анна', auth: { role: 'member', user: { id: 'me' } },
    asOfDate: '2026-12-11', basePath: '/',
  }} />)
  await screen.findByRole('group', { name: 'Быстрые фильтры' })
}

function titles() {
  return screen.queryAllByRole('article').map(el => within(el).getByRole('heading').textContent)
}

function click(name: string) {
  fireEvent.click(screen.getByRole('button', { name }))
}

test('mine uses account IDs despite duplicate names and combines with a case-insensitive note search', async () => {
  await openBoard([
    task('Обсудить сроки', { assignee: 'Анна П.', notes: 'Пилот в Казани' }),
    task('Проверить бюджет', { assigneeUserId: 'other', notes: 'Пилот в Казани' }),
    task('Раздать доступы', { assigneeUserId: null, notes: 'Пилот в Казани' }),
    task('Оформить заявку', { notes: 'Москва' }),
  ])
  click('Мои')
  expect(titles()).toEqual(['Обсудить сроки', 'Оформить заявку'])
  const search = screen.getByLabelText('Поиск поручений')
  fireEvent.change(search, { target: { value: '  кАзАнИ ' } })
  expect(titles()).toEqual(['Обсудить сроки'])
  click('Сбросить фильтры')
  expect(titles()).toHaveLength(4)
  expect((search as HTMLInputElement).value).toBe('')
})

test('overdue and awaiting response are disjoint, including at the boundary of the team date', async () => {
  const past = { dueDate: '2026-12-10' }
  await openBoard([
    task('Вчера', past),
    task('Сегодня', { dueDate: '2026-12-11' }),
    task('Нет даты', { dueDate: null }),
    task('Даты нет в календаре', { dueDate: '2026-02-30' }),
    task('В архиве', { ...past, archived: true }),
    task('Сдано', { ...past, status: 'done' }),
    task('Запрос', { ...past, assignmentState: 'pending' }),
    task('Отказ', { ...past, assignmentState: 'rejected' }),
  ])
  click('Просроченные')
  expect(titles()).toEqual(['Вчера'])
  expect(screen.getByText('Просрочено')).toBeTruthy()
  click('Ждут ответа')
  expect(titles()).toEqual(['Запрос'])
  expect(screen.queryByText('Просрочено')).toBeNull()
})

test('cycling the deadline sort restores the original order without changing columns', async () => {
  await openBoard([
    task('Средний', { dueDate: '2026-12-13' }),
    task('Ранний', { dueDate: '2026-12-11' }),
    task('Поздний', { dueDate: '2026-12-17' }),
    task('Уже готово', { dueDate: '2026-12-10', status: 'done' }),
  ])
  click('Сортировка по сроку')
  expect(titles()).toEqual(['Ранний', 'Средний', 'Поздний', 'Уже готово'])
  click('Сортировка по сроку')
  expect(titles()).toEqual(['Поздний', 'Средний', 'Ранний', 'Уже готово'])
  click('Сортировка по сроку')
  expect(titles()).toEqual(['Средний', 'Ранний', 'Поздний', 'Уже готово'])
  expect(within(screen.getByRole('region', { name: 'Готово' })).getByText('Уже готово')).toBeTruthy()
})
