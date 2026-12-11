import type { MouseEvent, ReactNode } from 'react'
import { appHref, sourcePath, type TaskSource } from './board'

export type Navigation = {
  basePath: string
  hrefFor?: (path: string) => string
  navigate?: (path: string) => void
}

export function BoardLink({ path, navigation, children }: {
  path: string
  navigation: Navigation
  children: ReactNode
}) {
  function follow(event: MouseEvent<HTMLAnchorElement>) {
    if (!navigation.navigate || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

    event.preventDefault()
    navigation.navigate(path)
  }

  return <a className="rb-link" href={navigation.hrefFor?.(path) ?? appHref(navigation.basePath, path)} onClick={follow}>{children}</a>
}

export function SourceLink({ source, navigation }: { source: TaskSource; navigation: Navigation }) {
  return <BoardLink path={sourcePath(source)} navigation={navigation}>К цитате ↗</BoardLink>
}

const taskDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

export function DueDate({ value, overdue }: { value?: string | null; overdue: boolean }) {
  if (!value) return <span>Срок не указан</span>

  const date = new Date(`${value}T00:00:00Z`)
  return <>
    <time dateTime={value}>{Number.isNaN(date.getTime()) ? value : taskDate.format(date)}</time>
    {overdue && <span className="rb-badge rb-badge-overdue">Просрочено</span>}
  </>
}
