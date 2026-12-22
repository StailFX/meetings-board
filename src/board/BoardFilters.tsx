import { Button, ButtonBase, SearchField, Select } from '@replica/ui'
import {
  FilterField,
  FilterFooterRow,
  FilterLabel,
  FilterMeta,
  FilterToolbar,
  QuickFilterBar,
  VisibleChip,
} from '../styles/filters.styles'
import { BoardIcon } from '../styles/links'
import type { QuickFilter, SortOrder } from './types'

export function BoardFilters({
  search,
  onSearchChange,
  meeting,
  meetings,
  onMeetingChange,
  selectedAssignee,
  assignees,
  onAssigneeChange,
  quickFilter,
  onQuickFilterChange,
  archivedCount,
  sortBy,
  onToggleSort,
  hasAnyFilter,
  onReset,
  visibleCount,
}: {
  search: string
  onSearchChange: (value: string) => void
  meeting: string
  meetings: Map<string, string>
  onMeetingChange: (value: string) => void
  selectedAssignee: string
  assignees: string[]
  onAssigneeChange: (value: string) => void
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
    <FilterToolbar className="rb-filters">
      <FilterField className="rb-filter-field">
        <FilterLabel className="rb-filter-label">Поиск</FilterLabel>
        <SearchField
          label="Поиск поручений"
          hideLabel
          placeholder="По названию, встрече, заметке…"
          value={search}
          onValueChange={onSearchChange}
        />
      </FilterField>
      <FilterField className="rb-filter-field">
        <FilterLabel className="rb-filter-label">Встреча</FilterLabel>
        <Select
          aria-label="Встреча"
          value={meeting}
          onChange={onMeetingChange}
          options={[
            { value: '', label: 'Все встречи' },
            ...[...meetings].map(([value, label]) => ({ value, label })),
          ]}
        />
      </FilterField>
      <FilterField className="rb-filter-field">
        <FilterLabel className="rb-filter-label">Исполнитель</FilterLabel>
        <Select
          aria-label="Исполнитель"
          value={selectedAssignee}
          onChange={onAssigneeChange}
          options={[
            { value: '', label: 'Все исполнители' },
            ...assignees.map(name => ({ value: name, label: name })),
          ]}
        />
      </FilterField>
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
    </FilterToolbar>
  )
}
