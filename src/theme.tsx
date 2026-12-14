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

export const rbFadeIn = keyframes`
  from { opacity: 0.8; }
  to { opacity: 1; }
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

  .replica-board .rb-pending,
  .replica-board .rb-column,
  .replica-board .rb-rejected,
  .replica-board .rb-card {
    position: relative;
  }

  .replica-board .rb-pending:has([aria-expanded='true']),
  .replica-board .rb-column:has([aria-expanded='true']),
  .replica-board .rb-rejected:has([aria-expanded='true']) {
    z-index: 15;
  }

  .replica-board .rb-card:has([aria-expanded='true']) {
    z-index: 10;
    opacity: 1;
  }

  .replica-board .rb-actions {
    min-width: 0;
  }

  .replica-board .rb-assignment {
    display: flex;
    flex: 1 1 100%;
    flex-wrap: wrap;
    min-width: 0;
    max-width: 100%;
    gap: 8px;
    color: ${boardTheme.muted};
    font-size: 13px;

    > span,
    .rb-assignment-select {
      flex: 1 1 100%;
      min-width: 0;
      max-width: 100%;
    }

    .rb-assignment-select {
      grid-template-columns: minmax(0, 1fr);
    }

    .rb-assignment-select > div {
      min-width: 0;
      max-width: 100%;
    }

    .rb-assignment-select [role='combobox'] {
      width: 100%;
      max-width: 100%;
      min-width: 0;

      > span {
        min-width: 0;
      }
    }

    .rb-assignment-select [role='listbox'] {
      width: 100%;
      max-width: 100%;
    }

    .rb-assignment-select [role='option'] {
      min-width: 0;

      > span {
        min-width: 0;
        overflow-wrap: anywhere;
      }

      > svg {
        flex-shrink: 0;
      }
    }
  }

  @container task (max-width: 300px) {
    .replica-board .rb-assignment-select [role='combobox'] {
      min-height: 44px;
    }

    .replica-board .rb-actions button {
      flex: 1 1 100%;
      min-width: 0;
      min-height: 44px;
      white-space: normal;
      overflow-wrap: anywhere;
    }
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
