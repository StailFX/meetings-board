/** @jest-environment jsdom */
import { deserialize, serialize } from 'node:v8'
import { IDBFactory } from 'fake-indexeddb'
import { fireEvent, render, screen, within } from '@testing-library/react'
import Screen from '../src/Screen'
import { demoBoard } from '../src/demoBoard'

function preview(actor: string, route = '/board') {
  return render(<Screen context={{
    actor, route, basePath: '/', asOfDate: '2026-12-11', services: demoBoard(actor),
  }} />)
}

function lane(name: string) {
  return within(screen.getByRole('region', { name }))
}

test('accepting and completing a preview task persists across mounts and retains its source for another actor', async () => {
  // jsdom lacks IndexedDB and structuredClone. The preview stores plain records.
  Object.assign(globalThis, { indexedDB: new IDBFactory() })
  if (!globalThis.structuredClone) {
    Object.assign(globalThis, { structuredClone: (value: unknown) => deserialize(serialize(value)) })
  }
  const board = preview('Анна')
  const title = 'Отправить смету'
  const queue = await screen.findByRole('region', { name: 'Ожидают ответа' })
  fireEvent.click(within(queue).getByRole('button', { name: 'Принять поручение' }))
  const card = (await lane('К работе').findByRole('heading', { name: title })).closest('article')!
  expect(within(queue).queryByText(title)).toBeNull()
  fireEvent.click(within(card).getByRole('combobox', { name: /Статус поручения/ }))
  fireEvent.click(screen.getByRole('option', { name: 'Готово' }))
  await lane('Готово').findByRole('heading', { name: title })
  board.unmount()

  const reopened = preview('Олег')
  const done = await screen.findByRole('region', { name: 'Готово' })
  const link = within(done).getByRole('link', { name: title })
  expect(link.getAttribute('href')).toBe('/board/tasks/t1')
  expect(within(link.closest('article')!).queryByRole('combobox')).toBeNull()
  expect(lane('К работе').queryByText(title)).toBeNull()
  reopened.unmount()

  preview('Анна', '/board/tasks/t1')
  const status = await screen.findByRole('combobox', { name: /Статус поручения/ })
  expect(status.textContent).toContain('Готово')
  expect(screen.getByRole('link', { name: 'К цитате' }).getAttribute('href')).toBe('/sources/m1/segments/t1-s')
  await expect(demoBoard('Анна').getTask('t1')).resolves.toMatchObject({
    assignmentState: 'accepted', status: 'done', revision: 3,
  })
})
