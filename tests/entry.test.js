jest.mock('react-dom/client', () => ({ createRoot: jest.fn() }))
jest.mock('../src/board.css?inline', () => '', { virtual: true })
const fs = require('node:fs')
const path = require('node:path')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { createRoot } = require('react-dom/client')
const { contractVersion, default: entry, mount, unmount } = require('../src/entry')
const ScreenModule = require('../src/Screen')
const Screen = ScreenModule.default
const { StandaloneBoard, standaloneHomeHref } = ScreenModule

afterEach(() => {
  delete global.window
})

test('fire.app can render the nested default and unmount independently of a RemoteSlot', () => {
  const remote = { render: jest.fn(), unmount: jest.fn() }
  const standalone = { render: jest.fn(), unmount: jest.fn() }
  createRoot.mockReturnValueOnce(remote).mockReturnValueOnce(standalone)
  const element = { nodeType: 1 }
  const context = { basePath: '/', services: {} }
  expect(contractVersion).toBe(1)
  const slot = mount(element, context)
  expect(remote.render.mock.calls[0][0]).toMatchObject({ type: Screen, props: { context } })
  expect(typeof entry.default).toBe('function')
  mount(entry.default, element)
  expect(standalone.render.mock.calls[0][0].type).toBe(entry.default)
  unmount()
  unmount()
  expect(standalone.unmount).toHaveBeenCalledTimes(1)
  expect(remote.unmount).not.toHaveBeenCalled()
  slot.unmount()
  expect(remote.unmount).toHaveBeenCalledTimes(1)
})

test('StandaloneBoard wraps the board in a single main landmark with Replica header and role select', () => {
  global.window = {
    location: { hostname: 'ift-1.brojs.ru', hash: '' },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  }
  const html = renderToStaticMarkup(React.createElement(StandaloneBoard))
  expect(html.match(/<main\b/g)).toHaveLength(1)
  expect(html).toContain('<main class="rb-standalone-shell">')
  expect(html).toContain('<header class="rb-standalone-bar">')
  expect(html).toContain('<a class="rb-standalone-brand" href="/meetings-intake">')
  expect(html).toContain('class="rb-standalone-mark"')
  expect(html).toContain('Реплика')
  expect(html).toContain('Участник')
  expect(html).toContain('<select>')
  expect(standaloneHomeHref('ift-1.brojs.ru')).toBe('/meetings-intake')
  expect(standaloneHomeHref('localhost')).toBe('/')
})

test('embedded Screen keeps section.replica-board.rb-embedded without adding a main landmark', () => {
  const html = renderToStaticMarkup(React.createElement(Screen, {
    context: { basePath: '/', embedded: true },
  }))
  expect(html).toContain('<section class="replica-board rb-embedded" aria-label="Доска поручений">')
  expect(html).not.toContain('<main')
  expect(html).not.toContain('rb-standalone-bar')
})

test('board.css scopes standalone body reset and styles the Replica sticky header', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'board.css'), 'utf8')
  expect(css).toContain('body.rb-standalone-body')
  expect(css).toContain('body:has(.rb-standalone-shell)')
  expect(css).toContain('margin: 0;')
  expect(css).toContain('background: #f6f7f1;')
  expect(css).toContain('background: #123a32;')
  expect(css).toContain('background: #d8f6a2;')
  expect(css).toContain('background: #1a4b41;')
  expect(css).toContain('border: 1px solid #487368;')
  expect(css).toContain('min-height: 36px;')
  expect(css).not.toMatch(/^body\s*\{/m)
})

test('StandaloneBoard renders 4-bar Replica logo, actor initial avatar, and 3-column loading skeleton with status text', () => {
  global.window = {
    location: { hostname: 'ift-1.brojs.ru', hash: '' },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  }
  const html = renderToStaticMarkup(React.createElement(StandaloneBoard))
  expect(html.match(/rb-mark-bar-\d/g)).toHaveLength(4)
  expect(html).toContain('class="rb-avatar rb-avatar-dark"')
  expect(html).toContain('>А<')
  expect(html).toContain('class="rb-skeleton-grid" role="status"')
  expect(html).toContain('Загружаем поручения…')
  expect(html.match(/class="rb-skeleton-col"/g)).toHaveLength(3)
})

test('board.css defines custom selects, refined lanes/cards, shimmer skeleton, and reduced-motion rules', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'board.css'), 'utf8')
  expect(css).toContain('appearance: none;')
  expect(css).toContain('stroke=\'%23103f36\'')
  expect(css).toContain('linear-gradient(135deg, #0d322b 0%, #134138 100%)')
  expect(css).toContain('linear-gradient(180deg, #fffaf0 0%, #fcf4e3 100%)')
  expect(css).toContain('#eef2ea')
  expect(css).toContain('#f1f5e9')
  expect(css).toContain('Georgia')
  expect(css).toContain('scale(0.985)')
  expect(css).toContain('@keyframes rbFadeUp')
  expect(css).toContain('@keyframes rbShimmer')
  expect(css).toContain('@media (prefers-reduced-motion: reduce)')
})
