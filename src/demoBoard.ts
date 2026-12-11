import fixture from '../fixtures/team_board_sample.json'
import { applyTaskUpdate, type BoardServices, type Task, type TaskChange } from './board'

const database = 'replica-board-preview'
const store = 'tasks'
const channel = typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel(database)
const meetings = new Map(fixture.meetings.map(meeting => [meeting.id, meeting.title]))
let connection: Promise<IDBDatabase> | undefined

function openBoard(): Promise<IDBDatabase> {
  if (!connection) {
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(database, 1)
      request.onupgradeneeded = () => {
        const tasks = request.result.createObjectStore(store, { keyPath: 'id' })
        for (const task of fixture.tasks as Task[]) {
          const entry = { ...task, meetingTitle: meetings.get(task.meetingId) }
          if (task.id === 't1') {
            entry.assignmentState = 'pending'
            entry.proposedBy = 'Редактор протокола'
          }
          tasks.add(entry)
        }
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    }).catch((error: unknown) => {
      connection = undefined
      throw error
    })
  }
  return connection
}

async function readTasks<Result>(read: (tasks: IDBObjectStore) => IDBRequest<Result>) {
  const db = await openBoard()
  return new Promise<Result>((resolve, reject) => {
    const request = read(db.transaction(store).objectStore(store))
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

const receipts = new Set<string>()

export function demoBoard(actor: string | undefined): BoardServices {
  return {
    async listTasks({ meetingId, assignee }) {
      const tasks = await readTasks<Task[]>(table => table.getAll())
      return tasks.filter(task => (!meetingId || task.meetingId === meetingId) && (!assignee || task.assignee === assignee))
    },
    getTask: taskId => readTasks<Task | undefined>(table => table.get(taskId)),
    async updateTask(command) {
      if (receipts.has(command.requestId)) return
      const db = await openBoard()
      return new Promise<void>((resolve, reject) => {
        const transaction = db.transaction(store, 'readwrite')
        const tasks = transaction.objectStore(store)
        const read = tasks.get(command.taskId)
        let updated: Task
        let error: unknown

        read.onsuccess = () => {
          try {
            if (!read.result) throw new Error('Поручение не найдено.')
            updated = applyTaskUpdate(read.result, command, actor)
            tasks.put(updated)
          } catch (reason) {
            error = reason
            transaction.abort()
          }
        }

        transaction.oncomplete = () => {
          receipts.add(command.requestId)
          channel?.postMessage({ id: updated.id, revision: updated.revision })
          resolve()
        }
        transaction.onabort = () => reject(error ?? transaction.error)
      })
    },
    subscribe(_entity, onChange) {
      const receive = (event: MessageEvent<TaskChange>) => onChange(event.data)
      channel?.addEventListener('message', receive)
      return () => channel?.removeEventListener('message', receive)
    },
  }
}
