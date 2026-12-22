import { Select } from '@replica/ui'
import { createRoot } from 'react-dom/client'
import fixture from '../fixtures/team_board_sample.json'
import { sourcePath } from './board'
import { demoBoard } from './demoBoard'
import { mount } from './entry'
import { BoardEmotionProvider } from './theme'
import { BoardHeader, BoardSection, Panel, QuoteBlock, StyledBoardLink } from './ui'

const roles = ['Анна', 'Олег', 'Редактор']
const roleKey = 'replica-board-preview-actor'
const savedRole = sessionStorage.getItem(roleKey)
const actor = roles.find(role => role === savedRole) ?? roles[0]
const DEV_ROOT_OPTIONS = { identifierPrefix: 'replica-board-' } as const
createRoot(document.getElementById('demo-role')!, DEV_ROOT_OPTIONS).render(
  <Select
    aria-label="Демороль"
    size="sm"
    value={actor}
    options={roles.map(name => ({ value: name, label: name }))}
    onChange={name => {
      sessionStorage.setItem(roleKey, name)
      location.reload()
    }}
  />,
)

const element = document.getElementById('app')!
const route = location.pathname
if (route.startsWith('/sources/')) {
  const segment = fixture.segments.find(item => sourcePath({ meetingId: item.meetingId, segmentId: item.id }) === route)
  const task = fixture.tasks.find(item => item.source.segmentId === segment?.id && item.meetingId === segment.meetingId)
  createRoot(element, DEV_ROOT_OPTIONS).render(
    <BoardEmotionProvider>
      <BoardSection as="main" className="replica-board">
        <BoardHeader className="rb-header">
          <h1>Реплика встречи</h1>
        </BoardHeader>
        <Panel as="section" className="rb-panel">
          {segment ? (
            <QuoteBlock className="rb-quote">{segment.rawText}</QuoteBlock>
          ) : (
            <p>Реплика не найдена.</p>
          )}
          <StyledBoardLink className="rb-link" href={task ? `/board/tasks/${task.id}` : '/board'}>
            ← К поручению
          </StyledBoardLink>
        </Panel>
      </BoardSection>
    </BoardEmotionProvider>,
  )
} else {
  mount(element, { basePath: '/', route, actor, asOfDate: fixture.asOfDate, services: demoBoard(actor) })
}
