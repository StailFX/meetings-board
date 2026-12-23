import type { ReactElement } from 'react'
import type { Task } from '../model/types'
import { CountBadge, LaneDot, SectionTitle } from '../styles/badges.styles'
import { PendingCardsGrid, PendingDeck, RejectedDeck } from '../styles/decks.styles'
import { MutedText } from '../styles/layout.styles'
import { BoardIcon } from './BoardIcon'

type RenderCard = (task: Task) => ReactElement

export function ArchivedDeck({ tasks, renderCard }: { tasks: readonly Task[]; renderCard: RenderCard }) {
  return (
    <PendingDeck className="rb-panel" aria-label="Архив поручений">
      <SectionTitle className="rb-section-title">
        <span>Архив</span>
        <CountBadge className="rb-count">{tasks.length}</CountBadge>
      </SectionTitle>
      <PendingCardsGrid className="rb-pending-cards">{tasks.map(renderCard)}</PendingCardsGrid>
    </PendingDeck>
  )
}

export function PendingQueueDeck({
  totalCount,
  visibleTasks,
  renderCard,
}: {
  totalCount: number
  visibleTasks: readonly Task[]
  renderCard: RenderCard
}) {
  return (
    <PendingDeck className="rb-panel rb-pending" aria-label="Ожидают ответа">
      <SectionTitle className="rb-section-title">
        <span className="rb-inbox"><BoardIcon name="inbox" /></span>
        <span>Ожидают ответа</span>
        <CountBadge className="rb-count">{totalCount}</CountBadge>
      </SectionTitle>
      {totalCount ? (
        <PendingCardsGrid className="rb-pending-cards">{visibleTasks.map(renderCard)}</PendingCardsGrid>
      ) : (
        <MutedText className="rb-muted">Сейчас нет запросов на подтверждение.</MutedText>
      )}
    </PendingDeck>
  )
}

export function RejectedQueueDeck({
  totalCount,
  visibleTasks,
  renderCard,
}: {
  totalCount: number
  visibleTasks: readonly Task[]
  renderCard: RenderCard
}) {
  return (
    <RejectedDeck className="rb-panel rb-rejected" aria-label="Отклонённые назначения">
      <SectionTitle className="rb-section-title">
        <LaneDot className="rb-lane-dot rb-lane-dot-rejected" $tone="rejected" aria-hidden="true" />
        <span>Отклонённые назначения</span>
        <CountBadge className="rb-count">{totalCount}</CountBadge>
      </SectionTitle>
      <PendingCardsGrid className="rb-pending-cards">{visibleTasks.map(renderCard)}</PendingCardsGrid>
    </RejectedDeck>
  )
}
