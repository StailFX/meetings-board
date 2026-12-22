import styled from '@emotion/styled'
import { tokens } from '@replica/ui'
import { rbFadeIn } from './boardGlobal.styles'
import { panelBase } from './layout.styles'
import { resolveTheme, transient } from './themeTokens'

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

export const ColumnsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
  margin-bottom: 20px;

  @container board (max-width: 920px) {
    gap: 16px;
    margin-bottom: 16px;
    grid-template-columns: minmax(0, 1fr);
  }
`

export const LaneColumn = styled('section', transient)<{ $dragOver?: boolean }>`
  display: grid;

  @container board (min-width: 620px) and (max-width: 920px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    > :nth-child(2):last-child { grid-column: 1 / -1; }
  }

  align-content: start;
  gap: 12px;
  padding: 16px;
  background: ${({ theme, $dragOver }) => ($dragOver ? resolveTheme(theme).pineSoft : resolveTheme(theme).lane)};
  border: 1px solid ${({ theme, $dragOver }) => ($dragOver ? resolveTheme(theme).success : tokens.color.line)};
  border-radius: ${({ theme }) => resolveTheme(theme).radii.lg};
  min-width: 0;
  .rs-stage & { animation: none; }
  animation: ${rbFadeIn} 160ms ease-out;
  transition: background 140ms ease, border-color 140ms ease;

  .rb-section-title {
    grid-column: 1 / -1;
    padding-bottom: 12px;
    border-bottom: 1px solid ${tokens.color.line};
  }
`

export const ColumnEmpty = styled.p`
  padding: 16px;
  border-radius: 11px;
  border: 1px dashed ${tokens.color.lineStrong};
  background: rgba(255, 255, 255, 0.45);
  color: ${({ theme }) => resolveTheme(theme).muted};
  font-size: 13.5px;
  text-align: center;
`
