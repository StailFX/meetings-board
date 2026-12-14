jest.mock('react-dom/client', () => ({ createRoot: jest.fn() }))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { createRoot } = require('react-dom/client')
const { Provider } = require('react-redux')
const { contractVersion, default: entry, mount, unmount } = require('../src/entry')
const ScreenModule = require('../src/Screen')
const Screen = ScreenModule.default
const { StandaloneBoard, standaloneHomeHref } = ScreenModule
const { BoardEmotionProvider, boardTheme, createBoardEmotionCache } = require('../src/theme')
const { tasks } = require('../fixtures/team_board_sample.json')

afterEach(() => {
  unmount()
  delete global.window
  jest.clearAllMocks()
})

test('fire.app can render the nested default and unmount independently of a RemoteSlot', () => {
  const remote = { render: jest.fn(), unmount: jest.fn() }
  const standalone = { render: jest.fn(), unmount: jest.fn() }
  createRoot.mockReturnValueOnce(remote).mockReturnValueOnce(standalone)
  const element = { nodeType: 1 }
  const context = { basePath: '/', services: {}, apiBaseUrl: '/custom-api/', flags: { trackerCopy: false } }
  expect(contractVersion).toBe(1)

  const slot = mount(element, context)
  const remoteElement = remote.render.mock.calls[0][0]
  expect(remoteElement.type).toBe(BoardEmotionProvider)
  const remoteProvider = remoteElement.props.children
  expect(remoteProvider.type).toBe(Provider)
  expect(remoteProvider.props.store.getState().board.trackerCopyEnabled).toBe(false)
  const remoteScreen = remoteProvider.props.children
  expect(remoteScreen.type).toBe(Screen)
  expect(remoteScreen.props.trackerCopyEnabled).toBe(false)
  expect(remoteScreen.props.context).toMatchObject({
    basePath: '/',
    services: {},
    apiBaseUrl: '/custom-api',
    trackerCopyEnabled: false,
  })

  expect(typeof entry.default).toBe('function')
  mount(entry.default, element)
  const standaloneElement = standalone.render.mock.calls[0][0]
  expect(standaloneElement.type).toBe(BoardEmotionProvider)
  const standaloneProvider = standaloneElement.props.children
  expect(standaloneProvider.type).toBe(Provider)
  expect(standaloneProvider.props.children.type).toBe(entry.default)

  unmount()
  unmount()
  expect(standalone.unmount).toHaveBeenCalledTimes(1)
  expect(remote.unmount).not.toHaveBeenCalled()
  slot.unmount()
  expect(remote.unmount).toHaveBeenCalledTimes(1)
})

test('standalone mount resolves BroJS virtual module and guards against stale unmounted renders', async () => {
  const firstRoot = { render: jest.fn(), unmount: jest.fn() }
  const secondRoot = { render: jest.fn(), unmount: jest.fn() }
  createRoot.mockReturnValueOnce(firstRoot).mockReturnValueOnce(secondRoot)

  let resolveVirtualModule
  const importMock = jest.fn(() => new Promise(resolve => { resolveVirtualModule = resolve }))
  global.window = {
    location: { hostname: 'ift-1.brojs.ru', hash: '', search: '' },
    System: { import: importMock },
  }

  const element = { nodeType: 1 }
  mount(entry.default, element)
  expect(importMock).toHaveBeenCalledWith('https://brojs.ru/virtual-module.js')
  expect(firstRoot.render).toHaveBeenCalledTimes(1)

  // Unmount before virtual module resolves — stale callback must not render again.
  unmount()
  resolveVirtualModule({
    getConfigValue: key => (key === 'meetings-board.api' ? 'https://replica.readmepls.ru/api/' : undefined),
    getFeatureValue: () => ({ on: false }),
    getNavigationValue: () => '/custom-intake',
  })
  await new Promise(resolve => setImmediate(resolve))
  expect(firstRoot.render).toHaveBeenCalledTimes(1)

  // Fresh mount receives resolved BroJS config, feature flag, and navigation href.
  importMock.mockResolvedValueOnce({
    getConfigValue: key => (key === 'meetings-board.api' ? 'https://replica.readmepls.ru/api/' : undefined),
    getFeatureValue: (app, key) => (app === 'meetings-board' && key === 'trackerCopy' ? { on: false } : undefined),
    getNavigationValue: key => (key === 'meetings-intake.main' ? '/custom-intake' : undefined),
  })
  mount(entry.default, element)
  await new Promise(resolve => setImmediate(resolve))

  expect(secondRoot.render).toHaveBeenCalledTimes(2)
  const updatedTree = secondRoot.render.mock.calls[1][0]
  const provider = updatedTree.props.children
  const renderedComponent = provider.props.children
  expect(renderedComponent.props).toEqual({
    apiBaseUrl: 'https://replica.readmepls.ru/api',
    trackerCopyEnabled: false,
    homeHref: '/custom-intake',
  })
  expect(provider.props.store.getState().board.trackerCopyEnabled).toBe(false)
})

test('StandaloneBoard wraps the board in a single main landmark with Replica header and role select', () => {
  global.window = {
    location: { hostname: 'ift-1.brojs.ru', hash: '', search: '' },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  }
  const html = renderToStaticMarkup(React.createElement(StandaloneBoard))
  expect(html.match(/<main\b/g)).toHaveLength(1)
  expect(html).toMatch(/<main class="rb-standalone-shell [^"]+">/)
  expect(html).toMatch(/<header class="rb-standalone-bar [^"]+">/)
  expect(html).toMatch(/<a class="rb-standalone-brand [^"]+" href="\/meetings-intake">/)
  expect(html).toMatch(/class="rb-standalone-mark [^"]+"/)
  expect(html).toContain('Реплика')
  expect(html).toContain('Участник')
  expect(html).toMatch(/<div[^>]+role="combobox"[^>]*>/)
  expect(html).toContain('aria-label="Участник"')
  expect(html).not.toContain('<select')
  expect(standaloneHomeHref('ift-1.brojs.ru')).toBe('/meetings-intake')
  expect(standaloneHomeHref('localhost')).toBe('/')
})

test('embedded Screen keeps section.replica-board.rb-embedded without adding a main landmark', () => {
  const html = renderToStaticMarkup(React.createElement(Screen, {
    context: { basePath: '/', embedded: true },
  }))
  expect(html).toMatch(/<section class="replica-board rb-embedded [^"]+" aria-label="Доска поручений">/)
  expect(html).not.toContain('<main')
  expect(html).not.toContain('rb-standalone-bar')
})

test('BoardEmotionProvider uses isolated cache key rb and exact v1.1.0 palette tokens', () => {
  const cache = createBoardEmotionCache()
  expect(cache.key).toBe('rb')
  expect(boardTheme).toMatchObject({
    pine: '#103f36',
    pineHover: '#165247',
    pineDeep: '#0a2b25',
    lime: '#d8f6a2',
    bg: '#f6f7f1',
    surface: '#ffffff',
    surfaceSoft: '#fafbf8',
    ink: '#172e29',
    muted: '#526961',
    coral: '#c94a3d',
    amber: '#c8841d',
  })

  global.window = {
    location: { hostname: 'ift-1.brojs.ru', hash: '', search: '' },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  }
  const html = renderToStaticMarkup(
    React.createElement(BoardEmotionProvider, { cache }, React.createElement(StandaloneBoard)),
  )
  expect(html).toContain('data-emotion="rb-global')
  expect(html).toContain('data-emotion="rb ')
  expect(html).toContain('body.rb-standalone-body,body:has(.rb-standalone-shell){margin:0;background:#f6f7f1;}')
  expect(html).toContain('linear-gradient(135deg, #0d322b 0%, #134138 100%)')
  expect(html).toContain('background:#1a4b41;')
  expect(html).toContain('border:1px solid #487368;')
  expect(html).toContain('min-height:36px;')
  expect(html).toContain('@media (prefers-reduced-motion: reduce)')
  expect(html).not.toMatch(/(?:^|[>}])body\{/)
})

test('StandaloneBoard renders 4-bar Replica logo, actor initial avatar, and 3-column loading skeleton with status text', () => {
  global.window = {
    location: { hostname: 'ift-1.brojs.ru', hash: '', search: '' },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  }
  const html = renderToStaticMarkup(React.createElement(StandaloneBoard))
  const markupWithoutStyles = html.replace(/<style[^>]*>[\s\S]*?<\/style>/g, '')
  expect(markupWithoutStyles.match(/rb-mark-bar-\d/g)).toHaveLength(4)
  expect(markupWithoutStyles).toMatch(/class="rb-avatar rb-avatar-dark [^"]+"/)
  expect(markupWithoutStyles).toContain('>А<')
  expect(markupWithoutStyles).toMatch(/class="rb-skeleton-grid [^"]+" role="status"/)
  expect(markupWithoutStyles).toContain('Загружаем поручения…')
  expect(markupWithoutStyles.match(/class="rb-skeleton-col [^"]+"/g)).toHaveLength(3)
})

test('Screen renders styled filters, mint response queue, Kanban lanes, and editorial quote via Emotion', () => {
  const boardHtml = renderToStaticMarkup(React.createElement(Screen, {
    context: {
      basePath: '/',
      route: '/board',
      actor: 'Анна',
      services: { listTasks: async () => tasks, getTask: async () => null, updateTask: async () => {} },
      initialTasks: tasks,
    },
  }))
  expect(boardHtml).not.toContain('<select')
  expect(boardHtml.match(/role="combobox"/g)).toHaveLength(2)
  expect(boardHtml).toContain('aria-label="Встреча"')
  expect(boardHtml).toContain('aria-label="Исполнитель"')
  expect(boardHtml.match(/d="M4 6l4 4 4-4" stroke="currentColor"/g)).toHaveLength(2)
  expect(boardHtml).toContain('#e5f1e7')
  expect(boardHtml).not.toContain('#f5dfae')
  expect(boardHtml).toContain('#eef2ea')
  expect(boardHtml).toContain('Показано:')

  const quotedTask = { ...tasks[0], quote: 'Подготовим финальный план до пятницы' }
  const detailHtml = renderToStaticMarkup(React.createElement(Screen, {
    context: {
      basePath: '/',
      route: '/board/tasks/t1',
      actor: 'Анна',
      services: { listTasks: async () => tasks, getTask: async () => quotedTask, updateTask: async () => {} },
      initialTasks: [quotedTask],
    },
  }))
  expect(detailHtml).toContain('#f1f5e9')
  expect(detailHtml).toContain('Georgia')
  expect(detailHtml).toContain('scale(0.985)')
  expect(detailHtml).toContain('Скопировать для трекера')
  expect(detailHtml).toMatch(/href="\/sources\/m1\/segments\/t1-s"[^>]*>.*?<span>К цитате<\/span><\/a>/)
  expect(detailHtml).toContain('Начать')
})

test('Screen hides the tracker copy button when trackerCopyEnabled is false while keeping other task actions', () => {
  const pendingTask = { ...tasks[0], assignmentState: 'pending' }
  const detailContext = {
    basePath: '/',
    route: '/board/tasks/t1',
    actor: 'Анна',
    services: { listTasks: async () => [pendingTask], getTask: async () => pendingTask, updateTask: async () => {} },
    initialTasks: [pendingTask],
  }

  const disabledViaProp = renderToStaticMarkup(
    React.createElement(Screen, { context: detailContext, trackerCopyEnabled: false }),
  )
  expect(disabledViaProp).not.toContain('Скопировать для трекера')
  expect(disabledViaProp).toMatch(/href="\/sources\/m1\/segments\/t1-s"[^>]*>.*?<span>К цитате<\/span><\/a>/)
  expect(disabledViaProp).toContain('Принять поручение')
  expect(disabledViaProp).toContain('Отклонить')

  const disabledViaFlags = renderToStaticMarkup(
    React.createElement(Screen, {
      context: { ...detailContext, flags: { trackerCopy: { on: false } } },
    }),
  )
  expect(disabledViaFlags).not.toContain('Скопировать для трекера')
  expect(disabledViaFlags).toMatch(/href="\/sources\/m1\/segments\/t1-s"[^>]*>.*?<span>К цитате<\/span><\/a>/)
  expect(disabledViaFlags).toContain('Принять поручение')
})
