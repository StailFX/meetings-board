import {
  BROJS_HOSTS,
  BROJS_VIRTUAL_MODULE_URL,
  isBrojsHost,
  loadBrojsVirtualModule,
  resolveBooleanFeature as resolveSharedBooleanFeature,
  resolveSafeApiBaseUrl as resolveSharedSafeApiBaseUrl,
  resolveSafeNavigationHref,
  unwrapVirtualModule,
  type BrojsVirtualModule,
  type HostLocationLike,
} from '@replica/ui/runtime'

const TRUSTED_API_ORIGIN = 'https://replica.readmepls.ru'

export { BROJS_HOSTS, isBrojsHost, unwrapVirtualModule }
export type { BrojsVirtualModule }
export type LocationLike = HostLocationLike
export type BrojsRuntime = { apiBaseUrl: string; trackerCopyEnabled: boolean; homeHref: string }

const defaultLocation = (): LocationLike | undefined => (typeof window !== 'undefined' ? window.location : undefined)
const safeCall = <T,>(fn: () => T): T | undefined => { try { return fn() } catch { return undefined } }
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const hasValue = (v: unknown) => v !== undefined && v !== null && v !== ''

export function resolveBooleanFeature(key: string, raw: unknown, search?: string, defaultValue = true): boolean {
  return resolveSharedBooleanFeature(key, raw, search ?? defaultLocation()?.search ?? '', defaultValue)
}

export function resolveSafeApiBaseUrl(configured: unknown, currentLocation?: LocationLike): string {
  const fallback = isBrojsHost(currentLocation ?? defaultLocation()) ? `${TRUSTED_API_ORIGIN}/api` : '/api'
  return resolveSharedSafeApiBaseUrl(configured, fallback, {
    allowedOrigins: [TRUSTED_API_ORIGIN], allowLocalHttp: false, allowBrojsHosts: false,
  })
}

export function resolveSafeHomeHref(configured: unknown, currentLocation?: LocationLike): string {
  const host = ((currentLocation ?? defaultLocation())?.hostname ?? '').toLowerCase()
  const fallback = host === 'ift-1.brojs.ru' ? '/meetings-intake' : '/'
  const safe = resolveSafeNavigationHref(configured, fallback, { allowHttps: false, allowRelative: true, allowHash: false })
  return safe.replace(/\/+$/, '') || '/'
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
  const system = typeof window !== 'undefined' ? (window as Window & { System?: { import?: unknown } }).System : undefined
  return typeof system?.import === 'function'
}

function readTrackerCopy(mod: BrojsVirtualModule | undefined): unknown {
  for (const app of ['meetings-board', 'meetings-intake'] as const) {
    const map = safeCall(() => mod?.getFeatures?.(app))
    const val = safeCall(() => mod?.getFeatureValue?.(app, 'trackerCopy')) ?? map?.trackerCopy
    if (hasValue(val)) return val
    if (isObject(map)) return false
  }
  return undefined
}

export async function loadBrojsRuntime(options?: {
  location?: LocationLike
  systemImport?: (url: string) => Promise<unknown>
}): Promise<BrojsRuntime> {
  const loc = options?.location ?? defaultLocation()
  const mod = options?.systemImport
    ? await loadBrojsVirtualModule<BrojsVirtualModule>(BROJS_VIRTUAL_MODULE_URL, 4000, { importer: options.systemImport })
    : hasBrojsSystemImport()
      ? await loadBrojsVirtualModule<BrojsVirtualModule>(BROJS_VIRTUAL_MODULE_URL, 4000)
      : undefined
  const boardApi = safeCall(() => mod?.getConfigValue?.('meetings-board.api'))
  const rawApi = hasValue(boardApi) ? boardApi : safeCall(() => mod?.getConfigValue?.('meetings-intake.api'))
  return {
    apiBaseUrl: resolveSafeApiBaseUrl(rawApi, loc),
    trackerCopyEnabled: resolveBooleanFeature('trackerCopy', readTrackerCopy(mod), loc?.search, true),
    homeHref: resolveSafeHomeHref(safeCall(() => mod?.getNavigationValue?.('meetings-intake.main')), loc),
  }
}
