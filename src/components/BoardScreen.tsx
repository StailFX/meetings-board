import { useRef, useState } from 'react'
import { resolveBooleanFeature } from '../brojsRuntime'
import type { BoardContext } from '../model/boardTypes'
import { detailId } from '../model/urlHelpers'
import { BoardStoreProvider, createBoardStore, type BoardStore } from '../store'
import { BoardSection } from '../styles/layout.styles'
import { Panel } from '../styles/panels.styles'
import { BoardEmotionProvider } from '../theme'
import { BoardContent } from './BoardContent'
import { BoardHeader } from './BoardHeader'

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
  const teamId = context.auth?.team?.id
  const [session, setSession] = useState<{ teamId?: string; store?: BoardStore }>({ teamId })
  let activeStore = session.store
  let activeCreateOpen = createOpen
  if (session.teamId !== teamId) {
    // The host can reuse its Redux provider and initial snapshot across teams.
    activeStore = createBoardStore({ trackerCopyEnabled: resolvedTrackerCopyEnabled })
    activeCreateOpen = false
    setSession({ teamId, store: activeStore })
    setCreateOpen(false)
  }
  const boardContext = activeStore && context.initialTasks ? { ...context, initialTasks: undefined } : context
  const taskId = detailId(context.route)
  const canCreate = Boolean(context.services?.createTask) && context.auth?.role !== 'viewer' && !taskId

  return (
    <BoardEmotionProvider>
      <BoardStoreProvider key={teamId} store={activeStore} initialTrackerCopyEnabled={resolvedTrackerCopyEnabled}>
        <BoardSection
          ref={rootRef}
          className={`replica-board${context.embedded ? ' rb-embedded' : ''}`}
          $embedded={Boolean(context.embedded)}
          aria-label="Доска поручений"
        >
          <BoardHeader canCreate={canCreate} onOpenCreate={() => setCreateOpen(true)} />
          {context.services ? (
            <BoardContent
              context={boardContext}
              services={context.services}
              trackerCopyEnabled={resolvedTrackerCopyEnabled}
              createOpen={activeCreateOpen}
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
