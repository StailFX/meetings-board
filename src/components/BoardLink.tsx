import { ActionPill } from '@replica/ui'
import type { MouseEvent, ReactNode } from 'react'
import type { Navigation } from '../model/boardTypes'
import { appHref, sourcePath } from '../model/sections'
import type { TaskSource } from '../model/types'
import { StatusBadge } from '../styles/badges.styles'
import { StyledBoardLink } from '../styles/panels.styles'
import { BoardIcon } from './BoardIcon'

export type { Navigation }

export function BoardLink({
  path,
  pill,
  navigation,
  children,
}: {
  path: string
  pill?: boolean
  navigation: Navigation
  children: ReactNode
}) {
  function follow(event: MouseEvent<HTMLAnchorElement>) {
    if (
      !navigation.navigate ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }

    event.preventDefault()
    navigation.navigate(path)
  }

  const href = navigation.hrefFor?.(path) ?? appHref(navigation.basePath, path)
  if (pill) {
    return (
      <ActionPill className="rb-source" leading={<BoardIcon name="quote" />} href={href} onClick={follow}>
        {children}
      </ActionPill>
    )
  }

  return (
    <StyledBoardLink className="rb-link" href={href} onClick={follow}>
      {children}
    </StyledBoardLink>
  )
}

export function SourceLink({ source, navigation }: { source: TaskSource; navigation: Navigation }) {
  return (
    <BoardLink pill path={sourcePath(source)} navigation={navigation}>
      К цитате
    </BoardLink>
  )
}

const taskDate = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

export function DueDate({ value, overdue }: { value?: string | null; overdue: boolean }) {
  if (!value) return <span>Срок не указан</span>

  const date = new Date(`${value}T00:00:00Z`)
  return (
    <>
      <time dateTime={value}>{Number.isNaN(date.getTime()) ? value : taskDate.format(date)}</time>
      {overdue && (
        <StatusBadge className="rb-badge rb-badge-overdue" $tone="overdue">
          Просрочено
        </StatusBadge>
      )}
    </>
  )
}
