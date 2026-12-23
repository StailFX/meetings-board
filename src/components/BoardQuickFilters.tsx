import { Button, ButtonBase } from '@replica/ui'
import type { QuickFilter, SortOrder } from '../model/boardTypes'
import { FilterFooterRow, FilterMeta } from '../styles/filters.styles'
import { QuickFilterBar, VisibleChip } from '../styles/quickFilters.styles'
import { BoardIcon } from './BoardIcon'

export function BoardQuickFilters({
  quickFilter,
  onQuickFilterChange,
  archivedCount,
  sortBy,
  onToggleSort,
  hasAnyFilter,
  onReset,
  visibleCount,
}: {
  quickFilter: QuickFilter
  onQuickFilterChange: (filter: QuickFilter) => void
  archivedCount: number
  sortBy: SortOrder
  onToggleSort: () => void
  hasAnyFilter: boolean
  onReset: () => void
  visibleCount: number
}) {
  const quickOptions: readonly (readonly [QuickFilter, string])[] = [
    ['all', 'Все'],
    ['mine', 'Мои'],
    ['overdue', 'Просроченные'],
    ['pending', 'Ждут ответа'],
    ...(archivedCount > 0 ? [['archived', `Архив (${archivedCount})`] as const] : []),
  ]

  return (
    <FilterFooterRow>
      <QuickFilterBar role="group" aria-label="Быстрые фильтры">
        {quickOptions.map(([key, label]) => (
          <ButtonBase
            key={key}
            type="button"
            aria-pressed={quickFilter === key}
            onClick={() => onQuickFilterChange(key)}
          >
            {label}
          </ButtonBase>
        ))}
        <ButtonBase
          type="button"
          aria-pressed={sortBy !== 'default'}
          aria-label="Сортировка по сроку"
          onClick={onToggleSort}
        >
          {sortBy === 'due_asc' ? 'По сроку ↑' : sortBy === 'due_desc' ? 'По сроку ↓' : 'По сроку'}
        </ButtonBase>
      </QuickFilterBar>
      <FilterMeta className="rb-filters-meta">
        <Button
          className="rb-button"
          variant="ghost"
          size="sm"
          type="button"
          disabled={!hasAnyFilter}
          aria-label="Сбросить фильтры"
          iconLeft={<BoardIcon name="reset" />}
          onClick={onReset}
        >
          Сбросить
        </Button>
        <VisibleChip className="rb-visible-chip" aria-live="polite">
          Показано: <strong>{visibleCount}</strong>
        </VisibleChip>
      </FilterMeta>
    </FilterFooterRow>
  )
}
