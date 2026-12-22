import { Button, Select } from '@replica/ui'
import { useEffect, useRef, useState } from 'react'
import { samePersonName } from '../domain/sections'
import { loadAssignees, type Assignee } from '../standBoard'
import type { BoardContext } from './types'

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
  const [attempt, setAttempt] = useState(0)
  const [members, setMembers] = useState<Assignee[]>()
  const [failed, setFailed] = useState(false)
  const [selected, setSelected] = useState('')
  const { apiBaseUrl, signal, onUnauthorized } = context
  const onUnauthorizedRef = useRef(onUnauthorized)
  onUnauthorizedRef.current = onUnauthorized

  useEffect(() => {
    if (!attempt || signal?.aborted) return
    const controller = new AbortController()
    let active = true
    const abort = () => controller.abort()
    signal?.addEventListener('abort', abort, { once: true })
    const timeout = window.setTimeout(abort, 20000)
    loadAssignees(apiBaseUrl, controller.signal, () => onUnauthorizedRef.current?.())
      .then(result => {
        if (!controller.signal.aborted) {
          setMembers(result.filter(member => member.id !== currentId))
        }
      })
      .catch(() => {
        if (!signal?.aborted && active) setFailed(true)
      })
      .finally(() => window.clearTimeout(timeout))
    return () => {
      active = false
      window.clearTimeout(timeout)
      signal?.removeEventListener('abort', abort)
      abort()
    }
  }, [attempt, apiBaseUrl, currentId, signal])

  function close() {
    setAttempt(0)
    setMembers(undefined)
    setFailed(false)
    setSelected('')
  }

  if (!attempt) {
    return (
      <Button
        className="rb-button"
        type="button"
        variant="secondary"
        disabled={locked}
        onClick={() => setAttempt(1)}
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
          <Button type="button" variant="secondary" onClick={() => { setFailed(false); setAttempt(attempt + 1) }}>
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
