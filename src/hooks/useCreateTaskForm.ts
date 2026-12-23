import { useState, type FormEvent } from 'react'
import type { BoardContext } from '../model/boardTypes'
import { buildCreateTaskCommand } from '../model/taskEdit'
import type { TaskCreateCommand } from '../model/types'
import { useCreateAssignees } from './useTeamAssignees'

export function useCreateTaskForm({
  open,
  context,
  creating,
  onClose,
  onCreate,
}: {
  open: boolean
  context: BoardContext
  creating: boolean
  onClose: () => void
  onCreate: (cmd: TaskCreateCommand) => Promise<boolean>
}) {
  const [title, setTitle] = useState('')
  const [assigneeId, setAssigneeId] = useState('')
  const [assigneeName, setAssigneeName] = useState('')
  const [dueDate, setDueDate] = useState<string | null>(null)
  const [notes, setNotes] = useState('')
  const teamAssignees = useCreateAssignees(open, context)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (creating || !title.trim()) return
    const cmd = buildCreateTaskCommand({
      title,
      pickedAssignee: teamAssignees.find(m => m.id === assigneeId),
      assigneeName,
      dueDate,
      notes,
    })
    if (await onCreate(cmd)) {
      onClose()
      setTitle(''); setAssigneeId(''); setAssigneeName(''); setDueDate(null); setNotes('')
    }
  }

  return {
    title, setTitle, assigneeId, setAssigneeId, assigneeName, setAssigneeName,
    dueDate, setDueDate, notes, setNotes, teamAssignees, handleSubmit,
  }
}
