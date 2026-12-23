import styled from '@emotion/styled'
import { tokens } from '@replica/ui'
import { panelBase } from './panels.styles'
import { resolveTheme } from './themeTokens'

export const PendingDeck = styled.section`
  ${panelBase}
  padding: 16px;
  border: 1px solid ${({ theme }) => resolveTheme(theme).lineStrong};
  background: ${({ theme }) => resolveTheme(theme).pineSoft};

  .rb-section-title {
    color: ${({ theme }) => resolveTheme(theme).pine};
    letter-spacing: -0.02em;
  }

  .rb-inbox {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    flex: none;
    color: ${({ theme }) => resolveTheme(theme).lime};
    background: ${({ theme }) => resolveTheme(theme).pine};
    border-radius: ${tokens.radius.sm};
    svg { width: 20px; height: 20px; }
  }

  .rb-count {
    margin-left: 0;
    background: ${({ theme }) => resolveTheme(theme).surface};
  }

  &:has(> .rb-muted) {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 16px;
    padding-block: 12px;
    background: transparent;
    .rb-section-title, .rb-muted { margin: 0; }
    .rb-section-title { font-size: 16px; }
    .rb-muted { font-size: 14px; }
  }

  .rb-pending-cards { grid-template-columns: minmax(0, 1fr); }

  @container board (min-width: 980px) {
    .rb-card-pending {
      display: grid;
      grid-template-columns: minmax(0, 1fr) fit-content(44%);
      column-gap: 24px;
      align-items: center;
    }
    .rb-task-meta { margin: 12px 0 0; }
    .rb-pending-note { flex: 1 1 0; min-width: 120px; }
    .rb-actions {
      grid-column: 2;
      grid-row: 1 / 3;
      padding-top: 0;
      border-top: 0;
      margin-top: 0;
    }
  }

  @container board (max-width: 350px) {
    .rb-section-title { font-size: 17px; }
    .rb-inbox { width: 28px; height: 28px; }
  }
`

export const PendingCardsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
  gap: 12px;
`

export const RejectedDeck = styled.section`
  ${panelBase}
  background: ${({ theme }) => resolveTheme(theme).surfaceSoft};
  border: 1px solid rgba(114, 96, 90, 0.18);
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.sm};
`
