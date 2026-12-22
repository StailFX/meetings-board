import { css } from '@emotion/react'
import styled from '@emotion/styled'
import { focusRing, tokens } from '@replica/ui'
import { resolveTheme, transient } from './themeTokens'

export type LaneTone = 'pending' | 'todo' | 'in_progress' | 'done' | 'rejected'
export type BadgeTone = LaneTone | 'overdue'
type ColumnTone = Exclude<LaneTone, 'pending'>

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

export const SectionTitle = styled.h2`
  display: flex;
  align-items: center;
  gap: 8px;
  overflow-wrap: anywhere;
`

const laneDotStyles: Record<ColumnTone, ReturnType<typeof css>> = {
  todo: css`background: ${tokens.color.muted}; box-shadow: 0 0 0 3.5px rgba(78, 122, 125, 0.17);`,
  in_progress: css`background: ${tokens.color.amber}; box-shadow: 0 0 0 3.5px rgba(196, 130, 26, 0.18);`,
  done: css`background: ${tokens.color.success}; box-shadow: 0 0 0 3.5px rgba(47, 125, 87, 0.17);`,
  rejected: css`background: ${tokens.color.subtle}; box-shadow: 0 0 0 3.5px rgba(140, 106, 100, 0.16);`,
}

export const LaneDot = styled('span', transient)<{ $tone: ColumnTone }>`
  width: 9px;
  height: 9px;
  flex: 0 0 auto;
  border-radius: ${tokens.radius.pill};
  ${({ $tone }) => laneDotStyles[$tone]}
`

export const CountBadge = styled.span`
  margin-left: auto;
  flex: none;
  min-width: 24px;
  line-height: 22px;
  padding: 0 8px;
  border-radius: ${tokens.radius.pill};
  background: rgba(255, 255, 255, 0.88);
  border: 1px solid ${tokens.color.line};
  color: ${({ theme }) => resolveTheme(theme).pine};
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  text-align: center;
`

const badgeToneStyles: Record<BadgeTone, ReturnType<typeof css>> = {
  todo: css`background: #e6eff0; color: #2f5b5e;`,
  in_progress: css`background: ${tokens.color.amberSoft}; color: #7d4f0a;`,
  done: css`background: ${tokens.color.pineSoft}; color: ${tokens.color.success};`,
  pending: css`background: ${tokens.color.pineSoft}; color: ${tokens.color.pine};`,
  rejected: css`background: #f2eae8; color: #6d4d47;`,
  overdue: css`background: ${tokens.color.coralSoft}; color: ${tokens.color.coral};`,
}

export const StatusBadge = styled('span', transient)<{ $tone?: BadgeTone }>`
  display: inline-flex;
  align-items: center;
  border-radius: ${tokens.radius.pill};
  padding: 3px 9px;
  background: ${tokens.color.pineSoft};
  color: ${({ theme }) => resolveTheme(theme).pine};
  font-size: 11.5px;
  font-weight: 700;
  line-height: 1.3;
  letter-spacing: 0.01em;
  white-space: nowrap;
  ${({ $tone }) => ($tone ? badgeToneStyles[$tone] : '')}
`

export const ExternalBadge = styled.a`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: ${tokens.radius.xs};
  background: ${tokens.color.pineSoft};
  border: 1px solid ${({ theme }) => resolveTheme(theme).line};
  color: ${({ theme }) => resolveTheme(theme).pine};
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;

  &:hover { background: ${tokens.color.track}; }
  &:focus-visible { ${focusRing}; }
`
