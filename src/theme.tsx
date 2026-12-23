import createCache, { type EmotionCache } from '@emotion/cache'
import { CacheProvider, Global, ThemeProvider } from '@emotion/react'
import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { boardGlobalStyles } from './styles/boardGlobal.styles'
import { rbBarWave, rbFadeIn, rbShimmer } from './styles/keyframes.styles'
import { boardTheme, resolveTheme, type BoardTheme } from './styles/themeTokens'

export { boardGlobalStyles, boardTheme, rbBarWave, rbFadeIn, rbShimmer, resolveTheme }
export type { BoardTheme }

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
