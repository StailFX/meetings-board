import { useCallback, useRef, useState, type RefObject } from 'react'
import { resolveBooleanFeature } from '../brojsRuntime'
import { isIsoDate, todayIsoDate } from '../domain/sections'
import type { BoardServices, Task, TaskChange } from '../domain/types'
import { BoardStoreProvider } from '../store'
import { BoardSection, Panel } from '../styles/layout.styles'
import { BoardEmotionProvider } from '../theme'
import { BoardColumns } from './BoardColumns'
import { BoardHeader, BoardStatusBanners } from './BoardHeader'
import { BoardSkeleton } from './BoardSkeleton'
import { CreateTaskDialog } from './CreateTaskDialog'
import { TaskCard } from './TaskCard'
import type { BoardContext } from './types'
import { detailId } from './urlHelpers'
import { useBoardData } from './useBoardData'

function BoardContent({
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
          <BoardColumns tasks={tasks} context={context} effectiveDate={effectiveDate} renderCard={taskCard} onDropTask={handleDropTask} />
        )
      )}
    </>
  )
}

export default function BoardScreen({
  context,
  trackerCopyEnabled,
}: {
  context: BoardContext
  trackerCopyEnabled?: boolean
}) {
  const resolvedTrackerCopyEnabled =
    trackerCopyEnabled ??
    context.trackerCopyEnabled ??
    resolveBooleanFeature(
      'trackerCopy',
      context.flags?.trackerCopy,
      typeof window !== 'undefined' ? window.location?.search : undefined,
      true,
    )

  const [createOpen, setCreateOpen] = useState(false)
  const rootRef = useRef<HTMLElement>(null)
  const taskId = detailId(context.route)
  const canCreate = Boolean(context.services?.createTask) && context.auth?.role !== 'viewer' && !taskId

  return (
    <BoardEmotionProvider>
      <BoardStoreProvider initialTrackerCopyEnabled={resolvedTrackerCopyEnabled}>
        <BoardSection
          ref={rootRef}
          className={`replica-board${context.embedded ? ' rb-embedded' : ''}`}
          $embedded={Boolean(context.embedded)}
          aria-label="Доска поручений"
        >
          <BoardHeader canCreate={canCreate} onOpenCreate={() => setCreateOpen(true)} />
          {context.services ? (
            <BoardContent
              context={context}
              services={context.services}
              trackerCopyEnabled={resolvedTrackerCopyEnabled}
              createOpen={createOpen}
              onCloseCreate={() => setCreateOpen(false)}
              rootRef={rootRef}
            />
          ) : (
            <Panel as="p" className="rb-panel">Доска пока не подключена к данным команды.</Panel>
          )}
        </BoardSection>
      </BoardStoreProvider>
    </BoardEmotionProvider>
  )
}
