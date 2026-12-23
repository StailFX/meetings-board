import styled from '@emotion/styled'
import { tokens } from '@replica/ui'
import { rbFadeIn } from './keyframes.styles'
import { resolveTheme } from './themeTokens'

export const FilterToolbar = styled.div`
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: minmax(220px, 1.35fr) repeat(2, minmax(0, 1fr));
  align-items: end;
  gap: 14px 16px;
  margin-bottom: 20px;
  padding: 18px 24px 16px;
  background: ${({ theme }) => resolveTheme(theme).surface};
  border: 1px solid ${tokens.color.line};
  border-radius: ${({ theme }) => resolveTheme(theme).radii.lg};
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.sm};
  .rs-stage & { animation: none; }
  animation: ${rbFadeIn} 160ms ease-out;

  @container board (max-width: 800px) {
    padding: 16px;
    gap: 12px;
    margin-bottom: 16px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    > :first-child { grid-column: 1 / -1; }
  }

  @container board (max-width: 459px) {
    grid-template-columns: minmax(0, 1fr);
  }
`

export const FilterFooterRow = styled.div`
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 16px;
  padding-top: 12px;
  border-top: 1px solid ${tokens.color.line};
`

export const FilterField = styled.div`
  display: grid;
  min-width: 0;
  gap: 8px;
`

export const FilterLabel = styled.span`
  color: ${({ theme }) => resolveTheme(theme).ink};
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
`

export const FilterMeta = styled.div`
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
  min-height: 40px;

  .rb-button { min-height: 40px; padding-inline: 8px; }
  .rb-button[aria-disabled='true'] {
    color: ${({ theme }) => resolveTheme(theme).muted};
    background: transparent;
    border-color: transparent;
  }

  @container board (max-width: 800px) {
    grid-column: 1 / -1;
    justify-content: space-between;
    min-height: 0;
  }
`
