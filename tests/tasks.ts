import { tasks as fixture } from '../fixtures/team_board_sample.json'
import type { Task } from '../src/board'

export const tasks: Task[] = fixture.map(task => {
  const { status, assignmentState } = task
  if (status !== 'todo' && status !== 'in_progress' && status !== 'done') {
    throw new Error('Invalid task status in fixture')
  }
  if (assignmentState !== 'accepted' && assignmentState !== 'pending' && assignmentState !== 'rejected') {
    throw new Error('Invalid assignment state in fixture')
  }
  return { ...task, status, assignmentState }
})
