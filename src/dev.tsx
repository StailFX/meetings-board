import { createRoot } from 'react-dom/client'
import fixture from '../fixtures/team_board_sample.json'
import { sourcePath } from './board'
import { demoBoard } from './demoBoard'
import { mount } from './entry'
import styles from './board.css?inline'

const roles = ['Анна', 'Олег', 'Редактор']
const roleKey = 'replica-board-preview-actor'
const savedRole = sessionStorage.getItem(roleKey)
const actor = roles.find(role => role === savedRole) ?? roles[0]
const role = document.querySelector<HTMLSelectElement>('#demo-role')!
for (const name of roles) role.add(new Option(name, name))
role.value = actor
role.addEventListener('change', () => {
  sessionStorage.setItem(roleKey, role.value)
  location.reload()
})

const element = document.getElementById('app')!
const route = location.pathname
if (route.startsWith('/sources/')) {
  const segment = fixture.segments.find(item => sourcePath({ meetingId: item.meetingId, segmentId: item.id }) === route)
  const task = fixture.tasks.find(item => item.source.segmentId === segment?.id && item.meetingId === segment.meetingId)
  createRoot(element).render(<main className="replica-board">
    <style>{styles}</style>
    <header className="rb-header"><h1>Реплика встречи</h1></header>
    <section className="rb-panel">
      {segment ? <blockquote className="rb-quote">{segment.rawText}</blockquote> : <p>Реплика не найдена.</p>}
      <a className="rb-link" href={task ? `/board/tasks/${task.id}` : '/board'}>← К поручению</a>
    </section>
  </main>)
} else {
  mount(element, { basePath: '/', route, actor, asOfDate: fixture.asOfDate, services: demoBoard(actor) })
}
