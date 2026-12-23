import fixture from '../../fixtures/team_board_sample.json'
import type { Task } from './types'

export const demoDatabase = 'replica-board-preview'
export const taskStoreName = 'tasks'
export const receiptStoreName = 'taskReceipts'
export const demoChannel = typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel(demoDatabase)

const meetings = new Map(fixture.meetings.map(meeting => [meeting.id, meeting.title]))
let connection: Promise<IDBDatabase> | undefined

export function openDemoBoardDb(): Promise<IDBDatabase> {
  if (!connection) {
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(demoDatabase, 2)
      request.onupgradeneeded = ({ oldVersion }) => {
        request.result.createObjectStore(receiptStoreName, { keyPath: 'requestId' })
        if (oldVersion !== 0) return

        const tasks = request.result.createObjectStore(taskStoreName, { keyPath: 'id' })
        for (const task of fixture.tasks as Task[]) {
          const entry = { ...task, meetingTitle: meetings.get(task.meetingId) }
          if (task.id === 't1') {
            entry.assignmentState = 'pending'
            entry.proposedBy = 'Редактор протокола'
          }
          tasks.add(entry)
        }
      }
      request.onsuccess = () => {
        const db = request.result
        db.onversionchange = () => {
          db.close()
          connection = undefined
        }
        resolve(db)
      }
      request.onerror = () => reject(request.error)
    }).catch((error: unknown) => {
      connection = undefined
      throw error
    })
  }
  return connection
}

export async function readDemoTasks<Result>(read: (tasks: IDBObjectStore) => IDBRequest<Result>) {
  const db = await openDemoBoardDb()
  return new Promise<Result>((resolve, reject) => {
    const request = read(db.transaction(taskStoreName).objectStore(taskStoreName))
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
