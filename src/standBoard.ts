import { createStandBoard as createStandBoardImpl } from './client/boardClient'
import {
  apiBase as apiBaseImpl,
  loadAssignees as loadAssigneesImpl,
  readSessionValue as readSessionValueImpl,
  removeSessionValue as removeSessionValueImpl,
  saveSessionValue as saveSessionValueImpl,
  type Assignee,
} from './client/session'
import { standaloneHref as standaloneHrefImpl } from './model/urlHelpers'

export type { Assignee }

export function apiBase(host: string) {
  return apiBaseImpl(host)
}

export function standaloneHref(path: string, host: string) {
  return standaloneHrefImpl(path, host)
}

export function readSessionValue(key: string) {
  return readSessionValueImpl(key)
}

export function saveSessionValue(key: string, value: string) {
  saveSessionValueImpl(key, value)
}

export function removeSessionValue(key: string) {
  removeSessionValueImpl(key)
}

export function loadAssignees(apiBaseUrl?: string, signal?: AbortSignal, onUnauthorized?: () => void) {
  return loadAssigneesImpl(apiBaseUrl, signal, onUnauthorized)
}

export function createStandBoard(getActor: () => string, apiBaseUrl?: string) {
  return createStandBoardImpl(getActor, apiBaseUrl)
}
