import { useEffect, useMemo, useRef, useState } from 'react'
import { resolveBooleanFeature, resolveSafeApiBaseUrl, resolveSafeHomeHref } from '../brojsRuntime'
import type { StandaloneBoardProps } from '../model/boardTypes'
import { samePersonName } from '../model/sections'
import { hrefFor, standaloneHomeHref, standaloneRoute } from '../model/urlHelpers'
import { createStandBoard, readSessionValue, saveSessionValue } from '../standBoard'
import { BoardStoreProvider } from '../store'
import { StandaloneShell } from '../styles/header.styles'
import { BoardEmotionProvider } from '../theme'
import BoardScreen from './BoardScreen'
import { StandaloneTopBar } from './StandaloneTopBar'

const actors = ['Анна', 'Олег', 'Редактор']
const actorKey = 'replica.shell.actor.v1'

export function StandaloneBoard({
  apiBaseUrl,
  trackerCopyEnabled,
  homeHref: configuredHomeHref,
}: StandaloneBoardProps = {}) {
  const [route, setRoute] = useState(standaloneRoute)
  const [actor, setActor] = useState(() => {
    const saved = readSessionValue(actorKey)
    return actors.find(name => samePersonName(name, saved)) ?? actors[0]
  })
  const currentActor = useRef(actor)
  const resolvedApiBaseUrl = resolveSafeApiBaseUrl(apiBaseUrl)
  const resolvedTrackerCopyEnabled =
    trackerCopyEnabled ??
    resolveBooleanFeature(
      'trackerCopy',
      undefined,
      typeof window !== 'undefined' ? window.location?.search : undefined,
      true,
    )
  const resolvedHomeHref = configuredHomeHref
    ? resolveSafeHomeHref(configuredHomeHref)
    : standaloneHomeHref(window.location.hostname)

  const services = useMemo(
    () => createStandBoard(() => currentActor.current, resolvedApiBaseUrl),
    [resolvedApiBaseUrl],
  )

  useEffect(() => {
    const sync = () => setRoute(standaloneRoute())
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  useEffect(() => {
    document.body?.classList.add('rb-standalone-body')
    return () => {
      document.body?.classList.remove('rb-standalone-body')
    }
  }, [])

  function selectActor(name: string) {
    currentActor.current = name
    setActor(name)
    saveSessionValue(actorKey, name)
  }

  return (
    <BoardEmotionProvider>
      <BoardStoreProvider initialTrackerCopyEnabled={resolvedTrackerCopyEnabled}>
        <StandaloneShell className="rb-standalone-shell">
          <StandaloneTopBar homeHref={resolvedHomeHref} actor={actor} actors={actors} onSelectActor={selectActor} />
          <BoardScreen
            context={{
              basePath: '/meetings-board',
              route,
              actor,
              services,
              apiBaseUrl: resolvedApiBaseUrl,
              trackerCopyEnabled: resolvedTrackerCopyEnabled,
              hrefFor,
              navigate: path => window.location.assign(hrefFor(path)),
            }}
            trackerCopyEnabled={resolvedTrackerCopyEnabled}
          />
        </StandaloneShell>
      </BoardStoreProvider>
    </BoardEmotionProvider>
  )
}
