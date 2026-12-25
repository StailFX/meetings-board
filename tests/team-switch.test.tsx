/** @jest-environment jsdom */
import { act } from 'react'
import { Provider } from 'react-redux'
import { fireEvent, render, screen, within } from '@testing-library/react'
import Screen, { type BoardContext } from '../src/Screen'
import * as stand from '../src/standBoard'
import { createBoardStore } from '../src/store'
import { tasks } from './tasks'

function openTeamBoard(updateTask = jest.fn()) {
  const store = createBoardStore()
  let team = 'A'
  const services = {
    listTasks: async () => [{ ...tasks[0], title: 'План ' + team }],
    getTask: jest.fn(), createTask: jest.fn(), updateTask,
  }
  function view() {
    const context: BoardContext = {
      basePath: '/', services,
      auth: { role: 'owner', team: { id: team }, user: { id: 'manager' } },
    }
    return <Provider store={store}><Screen context={context} /></Provider>
  }
  const { rerender } = render(view())
  return async () => {
    team = 'B'
    rerender(view())
    await screen.findByRole('heading', { name: 'План B' })
  }
}

test('switching teams closes the create dialog and starts with an empty draft', async () => {
  jest.spyOn(stand, 'loadAssignees').mockResolvedValue([])
  const switchTeam = openTeamBoard()
  await screen.findByRole('heading', { name: 'План A' })
  const open = () => fireEvent.click(screen.getByRole('button', { name: '+ Поручение' }))
  const title = () => within(screen.getByRole('dialog')).getByLabelText<HTMLInputElement>(/Формулировка/)
  open()
  fireEvent.change(title(), { target: { value: 'Черновик команды A' } })
  await switchTeam()
  expect(screen.queryByRole('dialog')).toBeNull()
  await act(async () => { open() })
  expect(title().value).toBe('')
})

test('a late write error from the previous team cannot block or change the current board', async () => {
  let fail!: (error: Error) => void
  const update = jest.fn(() => new Promise((_, reject) => { fail = reject }))
  const switchTeam = openTeamBoard(update)
  fireEvent.click(await screen.findByRole('combobox', { name: /Статус поручения: План A/ }))
  fireEvent.click(screen.getByRole('option', { name: 'Готово' }))
  expect(update).toHaveBeenCalledTimes(1)
  await switchTeam()
  fireEvent.click(screen.getByRole('combobox', { name: /Статус поручения: План B/ }))
  expect(screen.getByRole('option', { name: 'Готово' })).toBeTruthy()
  await act(async () => fail(new Error('Ошибка команды A')))
  expect(screen.queryByText('Ошибка команды A')).toBeNull()
  expect(screen.getByRole('heading', { name: 'План B' })).toBeTruthy()
})
