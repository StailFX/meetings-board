import type { ComponentType } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import Screen, { StandaloneBoard, type BoardContext } from './Screen'

export const contractVersion = 1 as const
export default { default: StandaloneBoard }

let standaloneRoot: Root | undefined

function isElement(value: unknown): value is HTMLElement {
  return typeof value === 'object' && value !== null && 'nodeType' in value && value.nodeType === 1
}

export function mount(element: HTMLElement, context: BoardContext): { unmount(): void }
export function mount(component: ComponentType, element: HTMLElement): void
export function mount(arg1: unknown, arg2?: unknown) {
  if (isElement(arg1)) {
    const root = createRoot(arg1)
    root.render(<Screen context={arg2 as BoardContext} />)
    return { unmount: () => root.unmount() }
  }
  if (typeof arg1 !== 'function' || !isElement(arg2)) throw new TypeError('Expected a component and mount element.')
  const Component = arg1 as ComponentType
  unmount()
  standaloneRoot = createRoot(arg2)
  standaloneRoot.render(<Component />)
}

export function unmount() {
  standaloneRoot?.unmount()
  standaloneRoot = undefined
}
