import { TextArea } from '@replica/ui'
import { describeActivity, formatActivityTime } from '../model/permissions'
import { trackerText } from '../model/sections'
import type { Task } from '../model/types'
import { ActivityList, ActivitySection, TrackerFallback, TrackerFallbackTitle } from '../styles/activity.styles'

export { TaskDetailMeta } from './TaskDetailMeta'

export function TaskDetailExtras({
  task,
  showManualCopy,
}: {
  task: Task
  showManualCopy: boolean
}) {
  return (
    <>
      {showManualCopy && (
        <TrackerFallback className="rb-tracker-fallback">
          <TrackerFallbackTitle className="rb-tracker-fallback-title">
            Скопируйте текст для трекера вручную
          </TrackerFallbackTitle>
          <TextArea
            className="rb-tracker-text"
            readOnly
            minRows={5}
            value={trackerText(task)}
            aria-label="Текст для трекера"
            onFocus={event => event.currentTarget.select()}
          />
        </TrackerFallback>
      )}
      {task.activity && task.activity.length > 0 && (
        <ActivitySection aria-label="История изменений">
          <h4>История изменений</h4>
          <ActivityList>
            {[...task.activity].reverse().map((item, idx) => (
              <li key={`${item.at}-${idx}`}>
                <span>
                  <strong>{item.actor}</strong> · {describeActivity(item)}
                </span>
                <time dateTime={item.at}>{formatActivityTime(item.at)}</time>
              </li>
            ))}
          </ActivityList>
        </ActivitySection>
      )}
    </>
  )
}
