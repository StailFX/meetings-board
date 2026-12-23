import { css } from '@emotion/react'
import styled from '@emotion/styled'
import { tokens } from '@replica/ui'
import { resolveTheme, transient } from './themeTokens'

export const TaskCardSurface = styled('article', transient)<{
  $detail?: boolean
  $pending?: boolean
  $rejected?: boolean
}>`
  min-width: 0;
  overflow-wrap: anywhere;
  display: flex;
  flex-direction: column;
  container: task / inline-size;
  ${({ $detail }) =>
    !$detail &&
    css`
      content-visibility: auto;
      contain-intrinsic-size: auto 210px;
    `}
  padding: ${({ theme, $detail }) =>
    ($detail ? resolveTheme(theme).spacing.detailCard : resolveTheme(theme).spacing.compactCard)};
  max-width: ${({ $detail }) => ($detail ? '780px' : 'none')};
  background: ${({ theme }) => resolveTheme(theme).surface};
  border: 1px solid ${({ theme, $pending }) => ($pending ? resolveTheme(theme).lineStrong : tokens.color.line)};
  border-radius: ${({ theme, $detail }) => ($detail ? resolveTheme(theme).radii.lg : resolveTheme(theme).radii.md)};
  box-shadow: ${({ theme, $detail }) =>
    ($detail ? resolveTheme(theme).shadows.detail : resolveTheme(theme).shadows.card)};
  opacity: ${({ $rejected }) => ($rejected ? 0.92 : 1)};
  transition: box-shadow 120ms ease, border-color 120ms ease;

  &:focus-within,
  &:hover {
    border-color: ${tokens.color.lineStrong};
    box-shadow: ${({ theme }) => resolveTheme(theme).shadows.cardHover};
  }

  h3 .rb-link {
    font: inherit;
    color: ${({ theme }) => resolveTheme(theme).ink};
    text-decoration: none;
    background-image: linear-gradient(currentColor, currentColor);
    background-repeat: no-repeat;
    background-position: 0 100%;
    background-size: 0% 1.5px;
    transition: color 0.15s ease, background-size 0.2s cubic-bezier(0.22, 1, 0.36, 1);

    &:hover { color: ${({ theme }) => resolveTheme(theme).pine}; background-size: 100% 1.5px; }
  }

  ${({ $detail }) =>
    $detail &&
    css`
      .rb-card-head h3 {
        font-size: clamp(20px, 2.5vw, 25px);
        font-weight: 700;
        letter-spacing: -0.025em;
        line-height: 1.25;
      }
      .rb-task-meta {
        margin: 16px 0;
        grid-template-columns: auto minmax(0, 1fr);
        gap: 0;
        border-top: 1px solid ${tokens.color.line};
      }
      .rb-task-meta dt, .rb-task-meta dd {
        padding: 12px 0;
        border-bottom: 1px solid ${tokens.color.line};
      }
      .rb-task-meta dt { padding-right: 16px; font-size: 13px; }
      .rb-task-meta dd { font-size: 14px; }
      .rb-actions { border-top: 0; padding-top: 4px; gap: 8px; }
    `}
`

export const CardHead = styled.div`
  @media (max-width: 900px) {
    h3 .rb-link { display: flex; align-items: center; min-height: 44px; }
  }
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px 10px;

  h3 { flex: 1 1 180px; min-width: 0; line-height: 1.32; }
`
