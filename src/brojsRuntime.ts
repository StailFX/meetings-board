const BROJS_VIRTUAL_MODULE_URL = 'https://brojs.ru/virtual-module.js'
const TRUSTED_API_ORIGIN = 'https://replica.readmepls.ru'
const BROJS_STAND_HOSTS = new Set(['ift-1.brojs.ru', 'static.brojs.ru'])

export type LocationLike = {
  hostname?: string
  search?: string
}

export type BrojsVirtualModule = {
  getConfigValue?: (key: string) => unknown
  getFeatureValue?: (appName: string, key: string, fallback?: unknown) => unknown
  getFeatures?: (appName: string) => Record<string, unknown> | undefined
  getNavigationValue?: (key: string) => unknown
}

export type BrojsRuntime = {
  apiBaseUrl: string
  trackerCopyEnabled: boolean
  homeHref: string
}

type SystemLoader = {
  import?: (url: string) => Promise<unknown>
}

function parseBooleanToken(value: unknown): boolean | undefined {
  if (typeof value === 'boolean') return value
  if (typeof value !== 'string') return undefined
  const normalized = value.trim().toLowerCase()
  if (normalized === 'false' || normalized === '0' || normalized === 'off' || normalized === 'no') {
    return false
  }
  if (normalized === 'true' || normalized === '1' || normalized === 'on' || normalized === 'yes') {
    return true
  }
  return undefined
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function defaultLocation(): LocationLike | undefined {
  return typeof window !== 'undefined' ? window.location : undefined
}

function safeCall<T>(fn: () => T): T | undefined {
  try {
    return fn()
  } catch {
    return undefined
  }
}

export function resolveBooleanFeature(
  key: string,
  raw: unknown,
  search?: string,
  defaultValue = true,
): boolean {
  const query = search ?? defaultLocation()?.search ?? ''
  if (query) {
    try {
      const params = new URLSearchParams(query)
      const override = params.get(`ff_${key}`)
      if (override !== null) {
        const parsedOverride = parseBooleanToken(override)
        if (parsedOverride !== undefined) return parsedOverride
      }
    } catch {
      // Ignore malformed search strings and fall through to config/default.
    }
  }

  const parsedDirect = parseBooleanToken(raw)
  if (parsedDirect !== undefined) return parsedDirect

  if (isRecord(raw)) {
    if (raw.on === false) return false
    const parsedValue = parseBooleanToken(raw.value)
    if (parsedValue !== undefined) return parsedValue
    if (raw.on === true) return true
  }

  return defaultValue
}

export function resolveSafeApiBaseUrl(
  configured: unknown,
  currentLocation?: LocationLike,
): string {
  const host = (currentLocation ?? defaultLocation())?.hostname ?? ''
  const fallback = BROJS_STAND_HOSTS.has(host) ? `${TRUSTED_API_ORIGIN}/api` : '/api'

  if (typeof configured !== 'string') return fallback
  const trimmed = configured.trim()
  if (!trimmed) return fallback

  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || trimmed.startsWith('/\\') || /[\r\n]/.test(trimmed)) {
      return fallback
    }
    const normalized = trimmed.replace(/\/+$/, '')
    return normalized || '/'
  }

  try {
    const parsed = new URL(trimmed)
    if (
      parsed.protocol === 'https:' &&
      parsed.origin === TRUSTED_API_ORIGIN &&
      !parsed.username &&
      !parsed.password &&
      !parsed.search &&
      !parsed.hash
    ) {
      return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '')
    }
  } catch {
    return fallback
  }

  return fallback
}

export function resolveSafeHomeHref(
  configured: unknown,
  currentLocation?: LocationLike,
): string {
  const host = (currentLocation ?? defaultLocation())?.hostname ?? ''
  const fallback = host === 'ift-1.brojs.ru' ? '/meetings-intake' : '/'

  if (typeof configured !== 'string') return fallback
  const trimmed = configured.trim()
  if (!trimmed || !trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\') || /[\r\n]/.test(trimmed)) {
    return fallback
  }
  const normalized = trimmed.replace(/\/+$/, '')
  return normalized || '/'
}

export function getInitialBrojsRuntime(currentLocation?: LocationLike): BrojsRuntime {
  const loc = currentLocation ?? defaultLocation()
  return {
    apiBaseUrl: resolveSafeApiBaseUrl(undefined, loc),
    trackerCopyEnabled: resolveBooleanFeature('trackerCopy', undefined, loc?.search, true),
    homeHref: resolveSafeHomeHref(undefined, loc),
  }
}

export function hasBrojsSystemImport(): boolean {
  if (typeof window === 'undefined') return false
  const system = (window as Window & { System?: SystemLoader }).System
  return typeof system?.import === 'function'
}

export async function loadBrojsRuntime(options?: {
  location?: LocationLike
  systemImport?: (url: string) => Promise<unknown>
}): Promise<BrojsRuntime> {
  const loc = options?.location ?? defaultLocation()
  const system = typeof window !== 'undefined'
    ? (window as Window & { System?: SystemLoader }).System
    : undefined
  const importer = options?.systemImport ?? (typeof system?.import === 'function' ? system.import.bind(system) : undefined)

  let mod: BrojsVirtualModule | undefined
  if (typeof importer === 'function') {
    try {
      const loaded = await Promise.resolve(importer(BROJS_VIRTUAL_MODULE_URL)).catch(() => undefined)
      if (isRecord(loaded)) {
        mod = loaded as BrojsVirtualModule
      }
    } catch {
      mod = undefined
    }
  }

  const boardApi = safeCall(() => mod?.getConfigValue?.('meetings-board.api'))
  const intakeApi = safeCall(() => mod?.getConfigValue?.('meetings-intake.api'))
  const rawApi = boardApi !== undefined && boardApi !== null && boardApi !== '' ? boardApi : intakeApi

  const boardMap = safeCall(() => mod?.getFeatures?.('meetings-board'))
  const intakeMap = safeCall(() => mod?.getFeatures?.('meetings-intake'))
  const boardTrackerCopy = safeCall(() => mod?.getFeatureValue?.('meetings-board', 'trackerCopy')) ?? boardMap?.trackerCopy
  const intakeTrackerCopy = safeCall(() => mod?.getFeatureValue?.('meetings-intake', 'trackerCopy')) ?? intakeMap?.trackerCopy
  const rawTrackerCopy =
    boardTrackerCopy !== undefined && boardTrackerCopy !== null && boardTrackerCopy !== ''
      ? boardTrackerCopy
      : isRecord(boardMap)
        ? false
        : intakeTrackerCopy !== undefined && intakeTrackerCopy !== null && intakeTrackerCopy !== ''
          ? intakeTrackerCopy
          : isRecord(intakeMap)
            ? false
            : undefined

  const rawHomeHref = safeCall(() => mod?.getNavigationValue?.('meetings-intake.main'))

  return {
    apiBaseUrl: resolveSafeApiBaseUrl(rawApi, loc),
    trackerCopyEnabled: resolveBooleanFeature('trackerCopy', rawTrackerCopy, loc?.search, true),
    homeHref: resolveSafeHomeHref(rawHomeHref, loc),
  }
}
