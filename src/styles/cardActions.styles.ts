import styled from '@emotion/styled'
import { tokens } from '@replica/ui'
import { resolveTheme } from './themeTokens'

export const CompactTaskSummary = styled.div`
  display: grid;
  gap: 8px;
  margin: 6px 0 10px;
  color: ${({ theme }) => resolveTheme(theme).muted};
  font-size: 13px;
  line-height: 1.4;

  .rb-due { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
`

export const CardActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: auto;
  padding-top: 10px;

  > .rb-status-select { flex: 0 1 124px; min-width: 0; max-width: 100%; }
  > .rb-pending-note { flex-basis: 100%; }
  > .rb-status-select + .rb-source { padding-inline: 8px; }
  &:empty { display: none; }

  > .rb-button, > .rb-source {
    gap: 6px;
    min-height: 40px;
    padding: 8px 12px;
    border-radius: ${tokens.radius.sm};
    justify-content: center;
    font-size: 13px;
    white-space: normal;
    text-align: center;
    svg { flex: none; display: block; }
  }

  @container task (min-width: 440px) { > .rb-button, > .rb-source { flex: 0 0 auto; } }
  @container task (max-width: 439px) {
    > .rb-button, > .rb-source { flex: 1 1 auto; }
    > .rb-pending-note { flex-basis: 100%; }
    &:has(> button + button) > .rb-source:last-child { flex-basis: 100%; }
  }
  @container task (max-width: 232px) { > .rb-button, > .rb-source { flex-basis: 100%; } }
`

export const PendingNote = styled.span`
  color: ${({ theme }) => resolveTheme(theme).muted};
  font-size: 12.5px;
  font-style: italic;
`
