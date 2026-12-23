import styled from '@emotion/styled'
import { tokens } from '@replica/ui'
import { resolveTheme } from './themeTokens'

export const VisibleChip = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  color: ${({ theme }) => resolveTheme(theme).muted};
  font-size: 13px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;

  strong { color: ${({ theme }) => resolveTheme(theme).pine}; font-weight: 750; }
`

export const QuickFilterBar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  flex: 1 1 auto;
  min-width: 0;

  button {
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    padding: 5px 12px;
    border-radius: ${tokens.radius.pill};
    border: 1px solid ${({ theme }) => resolveTheme(theme).line};
    background: ${({ theme }) => resolveTheme(theme).surface};
    color: ${({ theme }) => resolveTheme(theme).inkSoft};
    cursor: pointer;
    transition: background 140ms ease, border-color 140ms ease, color 140ms ease;
  }

  button[aria-pressed='true'] {
    background: ${({ theme }) => resolveTheme(theme).pine};
    border-color: ${({ theme }) => resolveTheme(theme).pine};
    color: ${tokens.color.surfaceSoft};
  }

  button:focus-visible {
    outline: 2px solid ${({ theme }) => resolveTheme(theme).success};
    outline-offset: 2px;
  }
`
