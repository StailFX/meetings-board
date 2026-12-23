import { Button, Select } from '@replica/ui'
import { useState } from 'react'
import { useAssignmentDirectory } from '../hooks/useTeamAssignees'
import type { BoardContext } from '../model/boardTypes'
import { samePersonName } from '../model/sections'

export function AssignmentControl({
  context,
  currentId,
  locked,
  onAssign,
}: {
  context: BoardContext
  currentId?: string | null
  locked: boolean
  onAssign: (id: string) => void
}) {
  const [selected, setSelected] = useState('')
  const { active, members, failed, open, retry, reset } = useAssignmentDirectory(context, currentId)

  function close() {
    reset()
    setSelected('')
  }

  if (!active) {
    return (
      <Button
        className="rb-button"
        type="button"
        variant="secondary"
        disabled={locked}
        onClick={open}
      >
        {currentId ? 'Переназначить' : 'Назначить исполнителя'}
      </Button>
    )
  }

  return (
    <div className="rb-assignment" role="group" aria-label="Назначение исполнителя">
      {failed ? (
        <>
          <span role="alert">Не удалось загрузить участников команды.</span>
          <Button type="button" variant="secondary" onClick={retry}>
            Повторить
          </Button>
        </>
      ) : !members ? (
        <span role="status">Загружаем участников…</span>
      ) : !members.length ? (
        <span role="status">Нет других доступных исполнителей.</span>
      ) : (
        <>
          <Select
            className="rb-assignment-select"
            aria-label="Новый исполнитель"
            placeholder="Выберите исполнителя"
            value={selected || null}
            disabled={locked}
            onChange={value => { if (!locked) setSelected(value) }}
            options={members.map(({ id, name }) => ({
              value: id,
              label: members.some(other => samePersonName(other.name, name) && other.id !== id)
                ? `${name} · ${id}`
                : name,
              disabled: locked,
            }))}
          />
          <span>Исполнителю нужно будет принять поручение.</span>
          <Button
            type="button"
            variant="primary"
            disabled={locked || !selected}
            onClick={() => { onAssign(selected); close() }}
          >
            Назначить
          </Button>
        </>
      )}
      <Button type="button" variant="secondary" onClick={close}>
        Отмена
      </Button>
    </div>
  )
}
