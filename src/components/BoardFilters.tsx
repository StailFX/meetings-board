import { SearchField, Select } from '@replica/ui'
import type { QuickFilter, SortOrder } from '../model/boardTypes'
import { FilterField, FilterLabel, FilterToolbar } from '../styles/filters.styles'
import { BoardQuickFilters } from './BoardQuickFilters'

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
      <BoardQuickFilters
        quickFilter={quickFilter}
        onQuickFilterChange={onQuickFilterChange}
        archivedCount={archivedCount}
        sortBy={sortBy}
        onToggleSort={onToggleSort}
        hasAnyFilter={hasAnyFilter}
        onReset={onReset}
        visibleCount={visibleCount}
      />
    </FilterToolbar>
  )
}
