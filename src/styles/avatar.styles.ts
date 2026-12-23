import { css } from '@emotion/react'
import styled from '@emotion/styled'
import { tokens } from '@replica/ui'
import { resolveTheme, transient } from './themeTokens'

export const AvatarChip = styled('span', transient)<{ $variant?: 'default' | 'subtle' | 'dark' }>`
  display: inline-grid;
  place-items: center;
  width: 22px;
  height: 22px;
  flex: 0 0 auto;
  border-radius: ${tokens.radius.pill};
  background: linear-gradient(135deg, ${tokens.color.pineSoft} 0%, ${tokens.color.track} 100%);
  border: 1px solid ${tokens.color.line};
  color: ${({ theme }) => resolveTheme(theme).pine};
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0;
  user-select: none;

  ${({ $variant, theme }) =>
    $variant === 'subtle' &&
    css`
      background: ${resolveTheme(theme).lane};
      border-color: ${tokens.color.line};
      color: ${resolveTheme(theme).muted};
    `}

  ${({ $variant, theme }) =>
    $variant === 'dark' &&
    css`
      width: 26px;
      height: 26px;
      background: rgba(216, 246, 162, 0.16);
      border: 1px solid rgba(216, 246, 162, 0.38);
      color: ${resolveTheme(theme).lime};
      font-size: 12px;
      @media (max-width: 480px) { width: 24px; height: 24px; font-size: 11px; }
    `}
`

export const AssigneeRow = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
`
