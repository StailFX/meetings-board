import { createDemoBoard } from './model/demoStore'
import type { BoardServices } from './model/types'

export function demoBoard(actor: string | undefined): BoardServices {
  return createDemoBoard(actor)
}
