import {
  type BrojsVirtualModule,
  loadBrojsRuntime,
  resolveSafeApiBaseUrl,
  resolveSafeHomeHref,
} from '../src/brojsRuntime'

describe('resolveSafeApiBaseUrl (board wrapper policy)', () => {
  test('allows trusted origin or relative path and applies host-specific fallback', () => {
    expect(resolveSafeApiBaseUrl('/api/', { hostname: 'localhost' })).toBe('/api')
    expect(resolveSafeApiBaseUrl('https://replica.readmepls.ru/api/', { hostname: 'localhost' }))
      .toBe('https://replica.readmepls.ru/api')
    expect(resolveSafeApiBaseUrl('http://localhost:8000/api', { hostname: 'localhost' })).toBe('/api')
    expect(resolveSafeApiBaseUrl('https://evil.example/api', { hostname: 'ift-1.brojs.ru' }))
      .toBe('https://replica.readmepls.ru/api')
    expect(resolveSafeApiBaseUrl(undefined, { hostname: 'static.brojs.ru' }))
      .toBe('https://replica.readmepls.ru/api')
    expect(resolveSafeApiBaseUrl(undefined, { hostname: 'localhost' })).toBe('/api')
  })
})

describe('resolveSafeHomeHref', () => {
  test('accepts safe relative navigation paths and rejects external or protocol-relative values', () => {
    expect(resolveSafeHomeHref('/meetings-intake/', { hostname: 'localhost' })).toBe('/meetings-intake')
    expect(resolveSafeHomeHref('/', { hostname: 'ift-1.brojs.ru' })).toBe('/')
    expect(resolveSafeHomeHref('https://evil.example/', { hostname: 'ift-1.brojs.ru' })).toBe('/meetings-intake')
    expect(resolveSafeHomeHref(undefined, { hostname: 'static.brojs.ru' })).toBe('/meetings-intake')
    expect(resolveSafeHomeHref('//evil.example', { hostname: 'localhost' })).toBe('/')
    expect(resolveSafeHomeHref('javascript:alert(1)', { hostname: 'localhost' })).toBe('/')
  })
})

describe('loadBrojsRuntime', () => {
  test('reads meetings-board config, feature flags, and navigation from BroJS virtual module with meetings-intake fallbacks', async () => {
    const systemImport = jest.fn(async (): Promise<BrojsVirtualModule> => ({
      getConfigValue: key => (key === 'meetings-intake.api' ? 'https://replica.readmepls.ru/api/' : undefined),
      getFeatureValue: (app, key) =>
        app === 'meetings-intake' && key === 'trackerCopy' ? { on: true, value: 'false' } : undefined,
      getNavigationValue: key => (key === 'meetings-intake.main' ? '/meetings-intake/' : undefined),
    }))

    const runtime = await loadBrojsRuntime({
      location: { hostname: 'localhost', search: '' },
      systemImport,
    })

    expect(systemImport).toHaveBeenCalledWith('https://brojs.ru/virtual-module.js')
    expect(runtime).toEqual({
      apiBaseUrl: 'https://replica.readmepls.ru/api',
      trackerCopyEnabled: false,
      homeHref: '/meetings-intake',
    })
  })

  test('falls back safely when virtual module import fails or returns untrusted config', async () => {
    const runtime = await loadBrojsRuntime({
      location: { hostname: 'ift-1.brojs.ru', search: '' },
      systemImport: async () => {
        throw new Error('offline')
      },
    })

    expect(runtime).toEqual({
      apiBaseUrl: 'https://replica.readmepls.ru/api',
      trackerCopyEnabled: true,
      homeHref: '/meetings-intake',
    })
  })

  test('treats trackerCopy omitted from BroJS getFeatures(meetings-board) as disabled (unchecked)', async () => {
    const runtime = await loadBrojsRuntime({
      location: { hostname: 'ift-1.brojs.ru', search: '' },
      systemImport: async () => ({
        getFeatures: (app: string) => (app === 'meetings-board' ? {} : undefined),
        getFeatureValue: () => undefined,
      }),
    })
    expect(runtime.trackerCopyEnabled).toBe(false)
  })

  test('normalizes uppercase hostnames and unwraps default-exported BroJS virtual modules', async () => {
    const runtime = await loadBrojsRuntime({
      location: { hostname: 'IFT-1.BROJS.RU', search: '' },
      systemImport: async () => ({
        default: {
          getConfigValue: (key: string) => (key === 'meetings-board.api' ? '/custom-api/' : undefined),
          getFeatureValue: () => false,
          getNavigationValue: () => '/meetings-intake/',
        },
      }),
    })
    expect(runtime).toEqual({
      apiBaseUrl: '/custom-api',
      trackerCopyEnabled: false,
      homeHref: '/meetings-intake',
    })
    expect(resolveSafeApiBaseUrl(undefined, { hostname: 'STATIC.BROJS.RU' }))
      .toBe('https://replica.readmepls.ru/api')
    expect(resolveSafeHomeHref(undefined, { hostname: 'IFT-1.BROJS.RU' })).toBe('/meetings-intake')
  })
})
