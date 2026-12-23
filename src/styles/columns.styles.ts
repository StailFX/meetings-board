import styled from '@emotion/styled'
import { tokens } from '@replica/ui'
import { rbFadeIn } from './keyframes.styles'
import { resolveTheme, transient } from './themeTokens'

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
