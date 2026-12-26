import { useCallback, useState, type RefObject } from 'react'
import { useBoardData } from '../hooks/useBoardData'
import type { BoardContext } from '../model/boardTypes'
import { isIsoDate, todayIsoDate } from '../model/sections'
import type { BoardServices, Task, TaskChange } from '../model/types'
import { Panel } from '../styles/panels.styles'
import { BoardColumns } from './BoardColumns'
import { BoardStatusBanners } from './BoardHeader'
import { BoardSkeleton } from './BoardSkeleton'
import { CreateTaskDialog } from './CreateTaskDialog'
import { TaskCard } from './TaskCard'

export function BoardContent({
  context,
  services,
  trackerCopyEnabled,
  createOpen,
  onCloseCreate,
  rootRef,
}: {
  context: BoardContext
  services: BoardServices<TaskChange | undefined>
  trackerCopyEnabled: boolean
  createOpen: boolean
  onCloseCreate: () => void
  rootRef: RefObject<HTMLElement>
}) {
  const {
    taskId, tasks, readError, feedback, working, creating, reload,
    effectiveTrackerCopy, handleTaskUpdate, handleDropTask, handleCreateTask,
  } = useBoardData({ context, services, trackerCopyEnabled, rootRef })

  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null)
  const effectiveDate = isIsoDate(context.asOfDate) ? context.asOfDate : todayIsoDate()
  const taskCard = useCallback(
    (task: Task) => (
      <TaskCard
        key={task.id}
        task={task}
        context={context}
        effectiveDate={effectiveDate}
        locked={working}
        detail={Boolean(taskId)}
        trackerCopyEnabled={effectiveTrackerCopy}
        onTaskUpdate={handleTaskUpdate}
        onDragTaskChange={setDraggingTaskId}
      />
    ),
    [context, effectiveDate, effectiveTrackerCopy, handleTaskUpdate, taskId, working],
  )
  const detailTask = taskId && tasks ? tasks.find(task => task.id === taskId) : undefined

  return (
    <>
      <CreateTaskDialog
        open={createOpen}
        context={context}
        effectiveDate={effectiveDate}
        creating={creating}
        onClose={onCloseCreate}
        onCreate={handleCreateTask}
      />
      <BoardStatusBanners taskId={taskId} context={context} feedback={feedback} readError={readError} onRetry={() => void reload()} />
      {!tasks && !readError && <BoardSkeleton />}
      {tasks && (
        taskId ? (
          detailTask ? taskCard(detailTask) : <Panel as="p" className="rb-panel">Поручение не найдено.</Panel>
        ) : (
          <BoardColumns
            tasks={tasks} context={context} effectiveDate={effectiveDate}
            draggingTaskId={draggingTaskId} renderCard={taskCard} onDropTask={handleDropTask}
          />
        )
      )}
    </>
  )
}
