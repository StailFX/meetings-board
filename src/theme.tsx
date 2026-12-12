import createCache, { type EmotionCache } from '@emotion/cache'
import { CacheProvider, Global, ThemeProvider, css, keyframes } from '@emotion/react'
import { createContext, useContext, useMemo, type ReactNode } from 'react'

export const boardTheme = {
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
  inkSoft: '#2e4a43',
  lane: '#eef2ea',
  line: '#d5dfd4',
  lineStrong: '#cfd9d2',
  radii: {
    sm: '10px',
    md: '13px',
    lg: '16px',
    pill: '999px',
  },
  shadows: {
    sm: '0 1px 2px rgba(16, 63, 54, 0.05), 0 4px 12px rgba(16, 63, 54, 0.04)',
    card: '0 1px 2px rgba(16, 63, 54, 0.05), 0 4px 12px rgba(16, 63, 54, 0.04)',
    cardHover: '0 8px 22px rgba(16, 63, 54, 0.09), 0 2px 6px rgba(16, 63, 54, 0.05)',
    detail: '0 2px 6px rgba(16, 63, 54, 0.05), 0 12px 28px rgba(16, 63, 54, 0.06)',
  },
  fonts: {
    sans: "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  },
} as const

export type BoardTheme = typeof boardTheme

declare module '@emotion/react' {
  export interface Theme extends BoardTheme {}
}

export const rbFadeUp = keyframes`
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`

export const rbSlideIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(-6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`

export const rbShimmer = keyframes`
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
`

export const rbBarWave = keyframes`
  0%, 100% {
    transform: scaleY(1);
  }
  50% {
    transform: scaleY(0.55);
  }
`

export const boardGlobalStyles = css`
  body.rb-standalone-body,
  body:has(.rb-standalone-shell) {
    margin: 0;
    background: ${boardTheme.bg};
  }

  @media (prefers-reduced-motion: reduce) {
    .rb-standalone-shell,
    .rb-standalone-shell *,
    .rb-standalone-shell *::before,
    .rb-standalone-shell *::after,
    .replica-board,
    .replica-board *,
    .replica-board *::before,
    .replica-board *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }

    .rb-card:not(.rb-card-detail):hover,
    .rb-button:active:not(:disabled),
    .rb-back .rb-link:hover {
      transform: none !important;
    }
  }
`

export function createBoardEmotionCache(): EmotionCache {
  return createCache({ key: 'rb' })
}

let browserBoardCache: EmotionCache | undefined
const BoardEmotionContext = createContext(false)

function getDefaultBoardCache(): EmotionCache {
  if (typeof document === 'undefined') {
    return createBoardEmotionCache()
  }
  browserBoardCache ??= createBoardEmotionCache()
  return browserBoardCache
}

export function BoardEmotionProvider({
  cache,
  children,
}: {
  cache?: EmotionCache
  children: ReactNode
}) {
  const hasParentProvider = useContext(BoardEmotionContext)
  const resolvedCache = useMemo(
    () => (hasParentProvider && !cache ? undefined : cache ?? getDefaultBoardCache()),
    [cache, hasParentProvider],
  )

  if (!resolvedCache) {
    return <>{children}</>
  }

  return (
    <BoardEmotionContext.Provider value={true}>
      <CacheProvider value={resolvedCache}>
        <ThemeProvider theme={boardTheme}>
          <Global styles={boardGlobalStyles} />
          {children}
        </ThemeProvider>
      </CacheProvider>
    </BoardEmotionContext.Provider>
  )
}
