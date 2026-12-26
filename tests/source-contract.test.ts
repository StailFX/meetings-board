/** @jest-environment jsdom */
import { createElement } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import Screen from '../src/Screen'
import { trackerText } from '../src/board'
import { tasks } from './tasks'

// meetings-protocol/server/store.py publishes a top-level sourceRevisionId.
// meetings-intake/src/sourceEvidence.ts reads the revisionId query parameter.
test.each([
  ['protocol publication', { sourceRevisionId: 'm1-r1', source: { meetingId: 'm1', segmentId: 't1-s' } }],
  ['nested revision', { source: { meetingId: 'm1', segmentId: 't1-s', sourceRevisionId: 'm1-r1' } }],
] as const)('source navigation identifies the original transcript for %s', async (_label, payload) => {
  const task = { ...tasks[0], ...payload }
  const navigate = jest.fn()
  const services = {
    listTasks: async () => [task], getTask: async () => task, updateTask: jest.fn(),
  }
  render(createElement(Screen, {
    context: { basePath: '/', route: '/board/tasks/t1', actor: 'Анна', services, navigate },
  }))
  fireEvent.click(await screen.findByRole('link', { name: 'К цитате' }))
  expect(navigate).toHaveBeenCalledTimes(1)
  const url = new URL(navigate.mock.calls[0][0], 'https://example.test')
  expect(url.pathname).toBe('/sources/m1/segments/t1-s')
  expect(url.searchParams.get('revisionId')).toBe('m1-r1')
})

test('tracker text preserves a top-level transcript revision on publication', () => {
  const task = { ...tasks[0], sourceRevisionId: 'm1-r1' }
  expect(trackerText(task)).toContain('/sources/m1/segments/t1-s?revisionId=m1-r1')
})
