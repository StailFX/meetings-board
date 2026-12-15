import fixture from '../fixtures/team_board_sample.json'
import { applyTaskUpdate, samePersonName, type BoardServices, type Task, type TaskChange, type TaskCommand } from './board'

const database = 'replica-board-preview'
const store = 'tasks'
const receipts = 'taskReceipts'
const channel = typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel(database)
const meetings = new Map(fixture.meetings.map(meeting => [meeting.id, meeting.title]))
let connection: Promise<IDBDatabase> | undefined

type UpdateResult = { revision: number }
type Receipt = TaskCommand & UpdateResult & { actor?: string }

function openBoard(): Promise<IDBDatabase> {
  if (!connection) {
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(database, 2)
      request.onupgradeneeded = ({ oldVersion }) => {
        request.result.createObjectStore(receipts, { keyPath: 'requestId' })
        if (oldVersion !== 0) return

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

async function readTasks<Result>(read: (tasks: IDBObjectStore) => IDBRequest<Result>) {
  const db = await openBoard()
  return new Promise<Result>((resolve, reject) => {
    const request = read(db.transaction(store).objectStore(store))
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function matchesCommand(receipt: Receipt, command: TaskCommand, actor: string | undefined) {
  const sameActor = (!receipt.actor && !actor) || samePersonName(receipt.actor, actor)
  return sameActor && receipt.taskId === command.taskId &&
    receipt.expectedRevision === command.expectedRevision && receipt.patch.status === command.patch.status &&
    receipt.patch.assignmentState === command.patch.assignmentState
}

export function demoBoard(actor: string | undefined): BoardServices {
  return {
    async listTasks({ meetingId, assignee }) {
      const tasks = await readTasks<Task[]>(table => table.getAll())
      return tasks.filter(task => (!meetingId || task.meetingId === meetingId) && (!assignee || samePersonName(task.assignee, assignee)))
    },
    getTask: taskId => readTasks<Task | undefined>(table => table.get(taskId)),
    async updateTask(command) {
      const db = await openBoard()
      return new Promise<UpdateResult>((resolve, reject) => {
        const transaction = db.transaction([store, receipts], 'readwrite')
        const tasks = transaction.objectStore(store)
        const commands = transaction.objectStore(receipts)
        const lookup: IDBRequest<Receipt | undefined> = commands.get(command.requestId)
        let result: UpdateResult
        let change: TaskChange | undefined
        let error: unknown

        function abort(reason: unknown) {
          error = reason
          transaction.abort()
        }

        lookup.onsuccess = () => {
          const receipt = lookup.result
          if (receipt) {
            if (!matchesCommand(receipt, command, actor)) {
              abort(new Error('Идентификатор запроса уже использован для другой команды.'))
              return
            }
            result = { revision: receipt.revision }
            return
          }

          const read: IDBRequest<Task | undefined> = tasks.get(command.taskId)
          read.onsuccess = () => {
            try {
              if (!read.result) throw new Error('Поручение не найдено.')
              const updated = applyTaskUpdate(read.result, command, actor)
              result = { revision: updated.revision }
              tasks.put(updated)
              commands.add({ ...command, ...result, actor } satisfies Receipt)
              change = { id: updated.id, revision: updated.revision }
            } catch (reason) {
              abort(reason)
            }
          }
        }

        transaction.oncomplete = () => {
          if (change) channel?.postMessage(change)
          resolve(result)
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
