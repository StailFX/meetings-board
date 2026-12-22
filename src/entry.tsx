import type { ComponentType } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { Provider } from 'react-redux'
import {
  getInitialBrojsRuntime,
  hasBrojsSystemImport,
  loadBrojsRuntime,
  resolveBooleanFeature,
  resolveSafeApiBaseUrl,
} from './brojsRuntime'
import Screen, { StandaloneBoard, type BoardContext, type StandaloneBoardProps } from './Screen'
import { createBoardStore, setTrackerCopyEnabled } from './store'
import { BoardEmotionProvider } from './theme'

export const contractVersion = 1 as const
export default { default: StandaloneBoard }

let standaloneRoot: Root | undefined
let standaloneMountGeneration = 0

function isElement(value: unknown): value is HTMLElement {
  return typeof value === 'object' && value !== null && 'nodeType' in value && value.nodeType === 1
}

export function mount(element: HTMLElement, context: BoardContext): { unmount(): void }
export function mount(component: ComponentType<StandaloneBoardProps>, element: HTMLElement): void
export function mount(arg1: unknown, arg2?: unknown) {
  if (isElement(arg1)) {
    const rawContext = (arg2 ?? { basePath: '/' }) as BoardContext
    const search = typeof window !== 'undefined' ? window.location?.search : ''
    const trackerCopyEnabled =
      rawContext.trackerCopyEnabled ??
      resolveBooleanFeature('trackerCopy', rawContext.flags?.trackerCopy, search, true)
    const apiBaseUrl = rawContext.apiBaseUrl
      ? resolveSafeApiBaseUrl(rawContext.apiBaseUrl)
      : undefined
    const resolvedContext: BoardContext = {
      ...rawContext,
      ...(apiBaseUrl ? { apiBaseUrl } : {}),
      trackerCopyEnabled,
    }
    const store = createBoardStore({ trackerCopyEnabled })
    const root = createRoot(arg1, { identifierPrefix: 'replica-board-' })
    root.render(
      <BoardEmotionProvider>
        <Provider store={store}>
          <Screen context={resolvedContext} trackerCopyEnabled={trackerCopyEnabled} />
        </Provider>
      </BoardEmotionProvider>,
    )
    return { unmount: () => root.unmount() }
  }

  if (typeof arg1 !== 'function' || !isElement(arg2)) {
    throw new TypeError('Expected a component and mount element.')
  }

  const Component = arg1 as ComponentType<StandaloneBoardProps>
  unmount()
  const generation = ++standaloneMountGeneration
  const initialRuntime = getInitialBrojsRuntime()
  const store = createBoardStore({ trackerCopyEnabled: initialRuntime.trackerCopyEnabled })
  const root = createRoot(arg2, { identifierPrefix: 'replica-board-' })
  standaloneRoot = root

  const renderStandalone = (runtime: StandaloneBoardProps) => {
    root.render(
      <BoardEmotionProvider>
        <Provider store={store}>
          <Component
            apiBaseUrl={runtime.apiBaseUrl}
            trackerCopyEnabled={runtime.trackerCopyEnabled}
            homeHref={runtime.homeHref}
          />
        </Provider>
      </BoardEmotionProvider>,
    )
  }

  renderStandalone(initialRuntime)

  if (hasBrojsSystemImport()) {
    void loadBrojsRuntime().then(runtime => {
      if (generation !== standaloneMountGeneration || standaloneRoot !== root) return
      store.dispatch(setTrackerCopyEnabled(runtime.trackerCopyEnabled))
      renderStandalone(runtime)
    })
  }
}

export function unmount() {
  standaloneMountGeneration++
  standaloneRoot?.unmount()
  standaloneRoot = undefined
}
