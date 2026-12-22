import { isBrojsHost } from '../brojsRuntime'
import { standaloneHref } from '../standBoard'

export function standaloneRoute() {
  return window.location.hash.slice(1) || '/board'
}

export function hrefFor(path: string) {
  return standaloneHref(path, window.location.hostname)
}

export function standaloneHomeHref(host: string) {
  return host.toLowerCase() === 'ift-1.brojs.ru' ? '/meetings-intake' : '/'
}

export function loginHref(host = typeof window !== 'undefined' ? window.location.hostname : '') {
  return isBrojsHost(host) ? '/les#/login' : '/login'
}

export function detailId(route: string | undefined) {
  const match = route?.match(/^\/board\/tasks\/([^/?#]+)\/?$/)
  if (!match) return undefined
  try { return decodeURIComponent(match[1]) } catch { return match[1] }
}

export const taskIdFromRoute = detailId

export function isSafeExternalUrl(value: string): boolean {
  const trimmed = value.trim()
  if (!/^https?:\/\//i.test(trimmed)) return false
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}
