import { Select } from '@replica/ui'
import { useEffect, useMemo, useRef, useState } from 'react'
import { resolveBooleanFeature, resolveSafeApiBaseUrl, resolveSafeHomeHref } from '../brojsRuntime'
import { samePersonName } from '../domain/sections'
import { createStandBoard, readSessionValue, saveSessionValue } from '../standBoard'
import { BoardStoreProvider } from '../store'
import { AvatarChip } from '../styles/badges.styles'
import {
  ActorControl,
  ActorLabel,
  ActorLabelText,
  BrandMark,
  BrandMarkBar,
  StandaloneBrand,
  StandaloneHeader,
  StandaloneShell,
} from '../styles/header.styles'
import { BoardEmotionProvider } from '../theme'
import BoardScreen from './BoardScreen'
import { initialFor } from './permissions'
import type { StandaloneBoardProps } from './types'
import { hrefFor, standaloneHomeHref, standaloneRoute } from './urlHelpers'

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
          <StandaloneHeader className="rb-standalone-bar">
            <StandaloneBrand className="rb-standalone-brand" href={resolvedHomeHref}>
              <BrandMark className="rb-standalone-mark" aria-hidden="true">
                <BrandMarkBar className="rb-mark-bar rb-mark-bar-1" $height={8} />
                <BrandMarkBar className="rb-mark-bar rb-mark-bar-2" $height={16} />
                <BrandMarkBar className="rb-mark-bar rb-mark-bar-3" $height={11} />
                <BrandMarkBar className="rb-mark-bar rb-mark-bar-4" $height={18} />
              </BrandMark>
              <span>Реплика</span>
            </StandaloneBrand>
            <ActorLabel className="rb-standalone-actor">
              <ActorLabelText className="rb-standalone-actor-label">Участник</ActorLabelText>
              <ActorControl className="rb-standalone-actor-control">
                <AvatarChip className="rb-avatar rb-avatar-dark" $variant="dark" aria-hidden="true">
                  {initialFor(actor)}
                </AvatarChip>
                <Select
                  aria-label="Участник"
                  size="sm"
                  value={actor}
                  onChange={selectActor}
                  options={actors.map(name => ({ value: name, label: name }))}
                />
              </ActorControl>
            </ActorLabel>
          </StandaloneHeader>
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
