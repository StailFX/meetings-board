import { Button } from '@replica/ui'
import type { BoardContext, BoardReadError } from '../model/boardTypes'
import { loginHref } from '../model/urlHelpers'
import type { BoardStatusMessage } from '../store/boardSlice'
import { BoardHeader as BoardHeaderBar, Eyebrow, HeaderRow } from '../styles/layout.styles'
import { BackRow, FeedbackBanner } from '../styles/panels.styles'
import { BoardLink } from './BoardLink'

export function BoardHeader({
  canCreate,
  onOpenCreate,
}: {
  canCreate: boolean
  onOpenCreate: () => void
}) {
  return (
    <BoardHeaderBar className="rb-header">
      <HeaderRow>
        <div>
          <Eyebrow className="rb-eyebrow">Реплика / Исполнение</Eyebrow>
          <h1>Доска поручений</h1>
        </div>
        {canCreate && (
          <Button type="button" variant="primary" size="sm" onClick={onOpenCreate}>
            + Поручение
          </Button>
        )}
      </HeaderRow>
    </BoardHeaderBar>
  )
}

export function BoardStatusBanners({
  taskId,
  context,
  feedback,
  readError,
  onRetry,
}: {
  taskId?: string
  context: BoardContext
  feedback: BoardStatusMessage | null
  readError: BoardReadError | null
  onRetry: () => void
}) {
  return (
    <>
      {taskId && (
        <BackRow className="rb-back">
          <BoardLink path="/board" navigation={context}>
            ← Все поручения
          </BoardLink>
        </BackRow>
      )}
      {feedback && (
        <FeedbackBanner
          as="p"
          className="rb-panel rb-feedback"
          $error={Boolean(feedback.error)}
          role={feedback.error ? 'alert' : 'status'}
        >
          {feedback.text}
        </FeedbackBanner>
      )}
      {readError && (
        <FeedbackBanner className="rb-panel rb-feedback" $error={true} role="alert">
          {readError.message}
          {readError.unauthorized && !context.embedded && (
            <Button as="a" className="rb-button" variant="primary" href={loginHref()}>
              Войти
            </Button>
          )}
          <Button
            type="button"
            className="rb-button rb-secondary"
            variant="secondary"
            onClick={onRetry}
          >
            Повторить
          </Button>
        </FeedbackBanner>
      )}
    </>
  )
}
