import { demoChannel, openDemoBoardDb, readDemoTasks, receiptStoreName, taskStoreName } from './demoDb'
import { matchesCommand, type Receipt, type UpdateResult } from './demoReceipts'
import { samePersonName } from './sections'
import { applyTaskUpdate } from './transitions'
import type { BoardServices, Task, TaskChange } from './types'

export function createDemoBoard(actor: string | undefined): BoardServices {
  return {
    async listTasks({ meetingId, assignee }) {
      const tasks = await readDemoTasks<Task[]>(table => table.getAll())
      return tasks.filter(task => (!meetingId || task.meetingId === meetingId) && (!assignee || samePersonName(task.assignee, assignee)))
    },
    getTask: taskId => readDemoTasks<Task | undefined>(table => table.get(taskId)),
    async updateTask(command) {
      const db = await openDemoBoardDb()
      return new Promise<UpdateResult>((resolve, reject) => {
        const transaction = db.transaction([taskStoreName, receiptStoreName], 'readwrite')
        const tasks = transaction.objectStore(taskStoreName)
        const commands = transaction.objectStore(receiptStoreName)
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
          if (change) demoChannel?.postMessage(change)
          resolve(result)
        }
        transaction.onabort = () => reject(error ?? transaction.error)
      })
    },
    subscribe(_entity, onChange) {
      const receive = (event: MessageEvent<TaskChange>) => onChange(event.data)
      demoChannel?.addEventListener('message', receive)
      return () => demoChannel?.removeEventListener('message', receive)
    },
  }
}
