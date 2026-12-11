jest.mock('react-dom/client', () => ({ createRoot: jest.fn() }))
jest.mock('../src/board.css?inline', () => '', { virtual: true })
const { createRoot } = require('react-dom/client')
const { contractVersion, default: entry, mount, unmount } = require('../src/entry')
const Screen = require('../src/Screen').default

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
