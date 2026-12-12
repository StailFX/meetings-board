import { css } from '@emotion/react'
import styled from '@emotion/styled'
import type { MouseEvent, ReactNode } from 'react'
import { appHref, sourcePath, type TaskSource } from './board'
import { rbBarWave, rbFadeUp, rbShimmer, rbSlideIn } from './theme'

const transient = {
  shouldForwardProp: (prop: string) => !prop.startsWith('$'),
}

export type LaneTone = 'pending' | 'todo' | 'in_progress' | 'done' | 'rejected'
export type BadgeTone = LaneTone | 'overdue'

/* ===== Standalone Shell & Sticky Header ===== */

export const StandaloneShell = styled.main`
  box-sizing: border-box;
  min-height: 100vh;
  min-width: 0;
  overflow-x: clip;
  background: ${({ theme }) => theme.bg};
  color: ${({ theme }) => theme.ink};
  font: 15px/1.5 ${({ theme }) => theme.fonts.sans};
  -webkit-font-smoothing: antialiased;

  *,
  *::before,
  *::after {
    box-sizing: inherit;
  }
`

export const StandaloneHeader = styled.header`
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 16px;
  padding: 12px clamp(16px, 3vw, 36px);
  background: #123a32;
  background-image: linear-gradient(135deg, #0d322b 0%, #134138 100%);
  border-bottom: 1px solid rgba(216, 246, 162, 0.16);
  box-shadow: 0 4px 16px rgba(9, 34, 29, 0.16);
  color: #fff;

  a:focus-visible {
    outline: 3px solid ${({ theme }) => theme.lime};
    outline-offset: 3px;
    border-radius: 6px;
  }

  @media (max-width: 480px) {
    padding: 10px 14px;
    gap: 8px 10px;
  }
`

export const StandaloneBrand = styled.a`
  display: inline-flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
  color: #fff;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.2;
  text-decoration: none;
  transition: color 0.18s ease;

  &:hover {
    color: ${({ theme }) => theme.lime};
  }

  &:hover .rb-mark-bar,
  &:focus-visible .rb-mark-bar {
    animation: ${rbBarWave} 0.65s cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  &:hover .rb-mark-bar-1,
  &:focus-visible .rb-mark-bar-1 {
    animation-delay: 0ms;
  }
  &:hover .rb-mark-bar-2,
  &:focus-visible .rb-mark-bar-2 {
    animation-delay: 75ms;
  }
  &:hover .rb-mark-bar-3,
  &:focus-visible .rb-mark-bar-3 {
    animation-delay: 150ms;
  }
  &:hover .rb-mark-bar-4,
  &:focus-visible .rb-mark-bar-4 {
    animation-delay: 225ms;
  }

  @media (max-width: 480px) {
    gap: 8px;
    font-size: 16px;
  }
`

export const BrandMark = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 2.5px;
  height: 20px;
  flex: 0 0 auto;
`

export const BrandMarkBar = styled('span', transient)<{ $height: number }>`
  display: block;
  width: 3px;
  height: ${({ $height }) => $height}px;
  border-radius: 999px;
  background: ${({ theme }) => theme.lime};
  transform-origin: center;
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease;
`

export const ActorLabel = styled.label`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
  color: #cde0d8;
  font-size: 13px;
  font-weight: 500;

  @media (max-width: 480px) {
    gap: 6px;
    font-size: 12px;
  }
`

export const ActorLabelText = styled.span`
  white-space: nowrap;
`

export const ActorControl = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  max-width: 100%;

  @media (max-width: 480px) {
    gap: 6px;
  }
`

export const ActorSelect = styled.select`
  appearance: none;
  -webkit-appearance: none;
  min-height: 36px;
  max-width: 100%;
  border: 1px solid #487368;
  border-radius: 10px;
  padding: 6px 32px 6px 12px;
  background: #1a4b41;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12' fill='none'%3E%3Cpath d='M2.5 4.25L6 7.75L9.5 4.25' stroke='%23d8f6a2' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 10px center;
  background-size: 12px 12px;
  color: #fff;
  color-scheme: dark;
  font: 600 14px/1.2 Inter, system-ui, -apple-system, sans-serif;
  cursor: pointer;
  transition: background-color 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;

  &:hover {
    background-color: #21594d;
    border-color: #6b9a8e;
  }

  &:focus-visible {
    outline: 2px solid transparent;
    border-color: ${({ theme }) => theme.lime};
    box-shadow: 0 0 0 3px rgba(216, 246, 162, 0.3);
  }

  option {
    background: #123a32;
    color: #fff;
  }

  @media (max-width: 480px) {
    padding: 6px 28px 6px 10px;
    font-size: 14px;
  }
`

/* ===== Board Section & Typography ===== */

export const BoardSection = styled('section', transient)<{ $embedded?: boolean }>`
  box-sizing: border-box;
  min-width: 0;
  padding: ${({ $embedded }) => ($embedded ? '0' : 'clamp(18px, 3vw, 36px)')};
  background: ${({ $embedded, theme }) => ($embedded ? 'transparent' : theme.bg)};
  color: ${({ theme }) => theme.ink};
  font: 15px/1.5 ${({ theme }) => theme.fonts.sans};

  *,
  *::before,
  *::after {
    box-sizing: inherit;
  }

  h1,
  h2,
  h3 {
    margin: 0;
    line-height: 1.22;
  }

  h1 {
    font-size: clamp(28px, 4vw, 42px);
    font-weight: 750;
    letter-spacing: -0.035em;
    color: #102a24;
  }

  h2 {
    font-size: 16px;
    font-weight: 700;
    letter-spacing: -0.015em;
  }

  h3 {
    font-size: 15.5px;
    font-weight: 650;
    letter-spacing: -0.01em;
  }

  p {
    margin: 0;
  }

  & :is(button, textarea, a):focus-visible {
    outline: 3px solid #2b6fb8;
    outline-offset: 2px;
    border-radius: 6px;
  }
`

export const BoardHeader = styled.header`
  margin-bottom: 22px;
`

export const Eyebrow = styled.p`
  color: ${({ theme }) => theme.muted};
  text-transform: uppercase;
  letter-spacing: 0.13em;
  font-size: 11px;
  font-weight: 700;
  margin: 0 0 8px;
`

export const SrOnly = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
`

export const MutedText = styled.p`
  color: ${({ theme }) => theme.muted};
`

export const MutedSpan = styled.span`
  color: ${({ theme }) => theme.muted};
`

/* ===== Avatar Chips ===== */

export const AvatarChip = styled('span', transient)<{ $variant?: 'default' | 'subtle' | 'dark' }>`
  display: inline-grid;
  place-items: center;
  width: 22px;
  height: 22px;
  flex: 0 0 auto;
  border-radius: 999px;
  background: linear-gradient(135deg, #e1ede3 0%, #d2e4d6 100%);
  border: 1px solid rgba(16, 63, 54, 0.13);
  color: ${({ theme }) => theme.pine};
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0;
  user-select: none;

  ${({ $variant }) =>
    $variant === 'subtle' &&
    css`
      background: #eff3ec;
      border-color: rgba(16, 63, 54, 0.1);
      color: #466057;
    `}

  ${({ $variant, theme }) =>
    $variant === 'dark' &&
    css`
      width: 26px;
      height: 26px;
      background: rgba(216, 246, 162, 0.16);
      border: 1px solid rgba(216, 246, 162, 0.38);
      color: ${theme.lime};
      font-size: 12px;

      @media (max-width: 480px) {
        width: 24px;
        height: 24px;
        font-size: 11px;
      }
    `}
`

export const AssigneeRow = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
`

/* ===== Filter Toolbar ===== */

export const FilterToolbar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px 16px;
  margin-bottom: 20px;
  padding: 14px 16px;
  background: ${({ theme }) => theme.surface};
  border: 1px solid rgba(16, 63, 54, 0.1);
  border-radius: 14px;
  box-shadow: ${({ theme }) => theme.shadows.sm};
  animation: ${rbFadeUp} 220ms cubic-bezier(0.22, 1, 0.36, 1) both;

  @media (max-width: 760px) {
    padding: 12px 14px;
    gap: 10px 12px;
  }
`

export const FilterField = styled.label`
  display: grid;
  flex: 0 1 224px;
  min-width: 0;
  gap: 5px;

  @media (max-width: 760px) {
    flex: 1 1 100%;
  }
`

export const FilterLabel = styled.span`
  color: ${({ theme }) => theme.muted};
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
`

export const FilterSelect = styled.select`
  appearance: none;
  -webkit-appearance: none;
  width: 100%;
  min-width: 0;
  min-height: 40px;
  border: 1.5px solid ${({ theme }) => theme.lineStrong};
  border-radius: 10px;
  padding: 8px 36px 8px 12px;
  background-color: ${({ theme }) => theme.surfaceSoft};
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 14 14' fill='none'%3E%3Cpath d='M3.25 5.25L7 9L10.75 5.25' stroke='%23103f36' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 11px center;
  background-size: 14px 14px;
  color: ${({ theme }) => theme.ink};
  font: 550 14px/1.3 Inter, system-ui, -apple-system, sans-serif;
  cursor: pointer;
  transition: background-color 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;

  &:hover {
    background-color: #f3f6ef;
    border-color: #aebfb5;
  }

  &:focus,
  &:focus-visible {
    outline: 2px solid transparent;
    background-color: #ffffff;
    border-color: ${({ theme }) => theme.pine};
    box-shadow: 0 0 0 3.5px rgba(16, 63, 54, 0.12);
  }

  @media (max-width: 760px) {
    font-size: 16px;
  }
`

export const FilterMeta = styled.div`
  display: inline-flex;
  align-items: center;
  margin-left: auto;
  min-height: 40px;

  @media (max-width: 760px) {
    margin-left: 0;
    min-height: auto;
  }
`

export const VisibleChip = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 12px;
  border-radius: 999px;
  background: #eff4eb;
  border: 1px solid rgba(16, 63, 54, 0.09);
  color: ${({ theme }) => theme.inkSoft};
  font-size: 13px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;

  strong {
    color: ${({ theme }) => theme.pine};
    font-weight: 750;
  }
`

/* ===== Buttons & Links ===== */

export const ActionButton = styled('button', transient)<{ $variant?: 'primary' | 'secondary' }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 38px;
  border: 1px solid ${({ theme, $variant }) => ($variant === 'secondary' ? '#cad6cd' : theme.pine)};
  border-radius: 10px;
  padding: 7px 14px;
  background: ${({ theme, $variant }) => ($variant === 'secondary' ? '#ffffff' : theme.pine)};
  color: ${({ theme, $variant }) => ($variant === 'secondary' ? theme.pine : '#fff')};
  font: 600 13.5px/1.25 Inter, system-ui, -apple-system, sans-serif;
  cursor: pointer;
  box-shadow: ${({ $variant }) =>
    $variant === 'secondary'
      ? '0 1px 2px rgba(16, 63, 54, 0.04)'
      : '0 1px 2px rgba(16, 63, 54, 0.14)'};
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease,
    transform 0.12s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.15s ease;

  &:hover:not(:disabled) {
    background: ${({ theme, $variant }) => ($variant === 'secondary' ? '#f1f6ee' : theme.pineHover)};
    border-color: ${({ theme, $variant }) => ($variant === 'secondary' ? '#9cb4a6' : theme.pineHover)};
    box-shadow: ${({ $variant }) =>
      $variant === 'secondary'
        ? '0 2px 6px rgba(16, 63, 54, 0.08)'
        : '0 3px 10px rgba(16, 63, 54, 0.18)'};
  }

  &:active:not(:disabled) {
    transform: scale(0.985);
  }

  &:disabled {
    opacity: 0.58;
    cursor: wait;
    box-shadow: none;
  }
`

export const StyledBoardLink = styled.a`
  color: ${({ theme }) => theme.pine};
  font-size: 13.5px;
  font-weight: 600;
  text-decoration: underline;
  text-decoration-color: rgba(16, 63, 54, 0.35);
  text-underline-offset: 0.2em;
  transition: color 0.15s ease, text-decoration-color 0.15s ease;

  &:hover {
    color: #216354;
    text-decoration-color: currentColor;
  }
`

export const BackRow = styled.p`
  margin-bottom: 16px !important;

  .rb-link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 6px 12px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.82);
    border: 1px solid rgba(16, 63, 54, 0.12);
    text-decoration: none;
    font-size: 13.5px;
    transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.15s ease;

    &:hover {
      background: #ffffff;
      border-color: rgba(16, 63, 54, 0.26);
      transform: translateX(-2px);
    }
  }
`

/* ===== Panels, Pending Deck, Kanban Columns ===== */

const panelBase = css`
  border-radius: 16px;
  padding: 18px;
  margin-bottom: 18px;
  animation: ${rbFadeUp} 220ms cubic-bezier(0.22, 1, 0.36, 1) both;

  p + button {
    margin-top: 12px;
  }
`

export const Panel = styled.div`
  ${panelBase}
  border: 1px solid rgba(16, 63, 54, 0.1);
  background: ${({ theme }) => theme.surface};
  box-shadow: ${({ theme }) => theme.shadows.sm};
`

export const EmptyPanel = styled(Panel)`
  text-align: left;
  padding: 22px 20px;
`

export const FeedbackBanner = styled('div', transient)<{ $error?: boolean }>`
  ${panelBase}
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding: 13px 16px;
  border: 1px solid ${({ $error }) => ($error ? '#d99f96' : 'rgba(16, 63, 54, 0.1)')};
  border-left: 4px solid ${({ theme, $error }) => ($error ? theme.coral : theme.pine)};
  background: ${({ $error }) => ($error ? '#fff5f3' : '#f4f9f2')};
  color: ${({ $error }) => ($error ? '#7d251d' : '#143a31')};
  box-shadow: ${({ theme }) => theme.shadows.sm};
  font-weight: 550;
  animation: ${rbSlideIn} 200ms cubic-bezier(0.22, 1, 0.36, 1) both;
`

export const SectionTitle = styled.h2`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
`

const laneDotStyles: Record<LaneTone, ReturnType<typeof css>> = {
  pending: css`
    background: #d4891a;
    box-shadow: 0 0 0 3.5px rgba(212, 137, 26, 0.2);
  `,
  todo: css`
    background: #4e7a7d;
    box-shadow: 0 0 0 3.5px rgba(78, 122, 125, 0.17);
  `,
  in_progress: css`
    background: #c4821a;
    box-shadow: 0 0 0 3.5px rgba(196, 130, 26, 0.18);
  `,
  done: css`
    background: #2f7d57;
    box-shadow: 0 0 0 3.5px rgba(47, 125, 87, 0.17);
  `,
  rejected: css`
    background: #8c6a64;
    box-shadow: 0 0 0 3.5px rgba(140, 106, 100, 0.16);
  `,
}

export const LaneDot = styled('span', transient)<{ $tone: LaneTone }>`
  width: 9px;
  height: 9px;
  flex: 0 0 auto;
  border-radius: 999px;
  ${({ $tone }) => laneDotStyles[$tone]}
`

export const CountBadge = styled.span`
  margin-left: auto;
  min-width: 24px;
  padding: 2px 9px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.88);
  border: 1px solid rgba(16, 63, 54, 0.09);
  color: ${({ theme }) => theme.pine};
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  text-align: center;
`

export const PendingDeck = styled.section`
  ${panelBase}
  border: 1px solid #e8d2a1;
  background: linear-gradient(180deg, #fffaf0 0%, #fcf4e3 100%);
  box-shadow: 0 3px 16px rgba(185, 134, 42, 0.09), inset 0 1px 0 rgba(255, 255, 255, 0.85);

  .rb-section-title {
    color: #5b3b09;
  }

  .rb-count {
    background: #f5dfae;
    border-color: rgba(154, 103, 18, 0.18);
    color: #6b4308;
  }
`

export const PendingCardsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
  gap: 12px;
`

export const RejectedDeck = styled.section`
  ${panelBase}
  background: #faf9f6;
  border: 1px solid rgba(114, 96, 90, 0.18);
  box-shadow: ${({ theme }) => theme.shadows.sm};
`

export const ColumnsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 18px;

  @media (max-width: 960px) {
    grid-template-columns: minmax(0, 1fr);
  }
`

export const LaneColumn = styled.section`
  display: grid;
  align-content: start;
  gap: 12px;
  padding: 16px;
  background: ${({ theme }) => theme.lane};
  border: 1px solid rgba(16, 63, 54, 0.08);
  border-radius: 16px;
  min-width: 0;
  animation: ${rbFadeUp} 220ms cubic-bezier(0.22, 1, 0.36, 1) both;

  .rb-section-title {
    margin-bottom: 2px;
    padding-bottom: 10px;
    border-bottom: 1px solid rgba(16, 63, 54, 0.08);
  }
`

export const ColumnEmpty = styled.p`
  padding: 14px 12px;
  border-radius: 11px;
  border: 1px dashed rgba(16, 63, 54, 0.16);
  background: rgba(255, 255, 255, 0.45);
  color: ${({ theme }) => theme.muted};
  font-size: 13.5px;
  text-align: center;
`

/* ===== Task Cards & Detail View ===== */

export const TaskCardSurface = styled('article', transient)<{
  $detail?: boolean
  $pending?: boolean
  $rejected?: boolean
}>`
  min-width: 0;
  overflow-wrap: anywhere;
  padding: ${({ $detail }) => ($detail ? 'clamp(20px, 3vw, 28px)' : '16px')};
  max-width: ${({ $detail }) => ($detail ? '780px' : 'none')};
  background: ${({ theme }) => theme.surface};
  border: 1px solid
    ${({ $pending }) => ($pending ? 'rgba(212, 165, 83, 0.42)' : 'rgba(16, 63, 54, 0.1)')};
  border-radius: ${({ $detail }) => ($detail ? '16px' : '13px')};
  box-shadow: ${({ theme, $detail }) => ($detail ? theme.shadows.detail : theme.shadows.card)};
  opacity: ${({ $rejected }) => ($rejected ? 0.92 : 1)};
  transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.18s ease,
    border-color 0.18s ease;
  animation: ${rbFadeUp} 220ms cubic-bezier(0.22, 1, 0.36, 1) both;

  ${({ $detail, theme }) =>
    !$detail &&
    css`
      &:hover {
        transform: translateY(-2px);
        border-color: rgba(16, 63, 54, 0.24);
        box-shadow: ${theme.shadows.cardHover};
      }
    `}

  h3 .rb-link {
    color: ${({ theme }) => theme.ink};
    text-decoration: none;
    background-image: linear-gradient(currentColor, currentColor);
    background-repeat: no-repeat;
    background-position: 0 100%;
    background-size: 0% 1.5px;
    transition: color 0.15s ease, background-size 0.2s cubic-bezier(0.22, 1, 0.36, 1);

    &:hover {
      color: ${({ theme }) => theme.pine};
      background-size: 100% 1.5px;
    }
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
        margin: 18px 0;
        gap: 0;
        border-top: 1px solid rgba(16, 63, 54, 0.1);
      }

      .rb-task-meta dt,
      .rb-task-meta dd {
        padding: 11px 0;
        border-bottom: 1px solid rgba(16, 63, 54, 0.08);
      }

      .rb-task-meta dt {
        padding-right: 22px;
        font-size: 13px;
      }

      .rb-task-meta dd {
        font-size: 14px;
      }

      .rb-actions {
        border-top: 0;
        padding-top: 4px;
        gap: 10px 14px;
      }
    `}
`

export const CardHead = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px 10px;

  h3 {
    flex: 1 1 180px;
    min-width: 0;
  }
`

const badgeToneStyles: Record<BadgeTone, ReturnType<typeof css>> = {
  todo: css`
    background: #e6eff0;
    color: #2f5b5e;
  `,
  in_progress: css`
    background: #fdf0d5;
    color: #7d4f0a;
  `,
  done: css`
    background: #dff2e7;
    color: #1f5c3e;
  `,
  pending: css`
    background: #ffefd2;
    color: #7c4f0d;
  `,
  rejected: css`
    background: #f2eae8;
    color: #6d4d47;
  `,
  overdue: css`
    background: #fde6df;
    color: #9c382c;
  `,
}

export const StatusBadge = styled('span', transient)<{ $tone?: BadgeTone }>`
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  padding: 3px 9px;
  background: #e7f0e4;
  color: ${({ theme }) => theme.pine};
  font-size: 11.5px;
  font-weight: 700;
  line-height: 1.3;
  letter-spacing: 0.01em;
  white-space: nowrap;
  ${({ $tone }) => ($tone ? badgeToneStyles[$tone] : '')}
`

export const QuoteBlock = styled.blockquote`
  margin: 16px 0 18px;
  padding: 15px 18px;
  background: #f1f5e9;
  border: 1px solid rgba(16, 63, 54, 0.1);
  border-left: 3.5px solid ${({ theme }) => theme.pine};
  border-radius: 0 12px 12px 0;
  color: #19322c;
  font-family: ${({ theme }) => theme.fonts.serif};
  font-style: italic;
  font-size: 16px;
  line-height: 1.62;
`

export const TaskMeta = styled.dl`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 7px 14px;
  margin: 13px 0;
  font-size: 13px;
  align-items: center;

  dt {
    color: ${({ theme }) => theme.muted};
    font-size: 12px;
    font-weight: 550;
  }

  dd {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    align-items: center;
    color: ${({ theme }) => theme.ink};
    font-weight: 500;
  }
`

export const CardActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  padding-top: 10px;
  border-top: 1px solid rgba(16, 63, 54, 0.07);
`

export const PendingNote = styled.span`
  color: ${({ theme }) => theme.muted};
  font-size: 12.5px;
  font-style: italic;
`

export const TrackerFallback = styled.div`
  display: grid;
  gap: 8px;
  margin-top: 16px;
  padding: 14px;
  min-width: 0;
  border-radius: 12px;
  background: #f6f9f2;
  border: 1px solid #d1ddd0;
  animation: ${rbFadeUp} 200ms cubic-bezier(0.22, 1, 0.36, 1) both;
`

export const TrackerFallbackTitle = styled.p`
  color: ${({ theme }) => theme.pine};
  font-size: 12.5px;
  font-weight: 650;
`

export const TrackerTextarea = styled.textarea`
  width: 100%;
  max-width: 100%;
  min-width: 0;
  border: 1.5px solid ${({ theme }) => theme.lineStrong};
  border-radius: 9px;
  padding: 10px 12px;
  background: #ffffff;
  color: ${({ theme }) => theme.ink};
  font: 13px/1.5 ${({ theme }) => theme.fonts.mono};
  resize: vertical;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;

  &:focus {
    outline: 2px solid transparent;
    border-color: ${({ theme }) => theme.pine};
    box-shadow: 0 0 0 3.5px rgba(16, 63, 54, 0.12);
  }

  @media (max-width: 760px) {
    font-size: 16px;
  }
`

/* ===== Shimmer Loading Skeleton ===== */

const shimmerBase = css`
  display: block;
  background: linear-gradient(90deg, #e5ece1 25%, #f3f6ef 50%, #e5ece1 75%);
  background-size: 200% 100%;
  animation: ${rbShimmer} 1.5s ease-in-out infinite;
`

export const SkeletonGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 18px;

  @media (max-width: 960px) {
    grid-template-columns: minmax(0, 1fr);
  }
`

export const SkeletonColumn = styled.div`
  display: grid;
  align-content: start;
  gap: 12px;
  padding: 16px;
  background: ${({ theme }) => theme.lane};
  border: 1px solid rgba(16, 63, 54, 0.08);
  border-radius: 16px;
`

export const SkeletonLaneHead = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(16, 63, 54, 0.07);
`

export const SkeletonCard = styled.div`
  display: grid;
  gap: 10px;
  padding: 16px;
  background: #ffffff;
  border: 1px solid rgba(16, 63, 54, 0.08);
  border-radius: 13px;
  box-shadow: ${({ theme }) => theme.shadows.card};
`

export const SkeletonDot = styled.span`
  ${shimmerBase}
  width: 10px;
  height: 10px;
  border-radius: 999px;
`

export const SkeletonLine = styled('span', transient)<{ $width?: string; $height?: number }>`
  ${shimmerBase}
  width: ${({ $width }) => $width ?? '100%'};
  height: ${({ $height }) => $height ?? 12}px;
  border-radius: 6px;
`

export const SkeletonPill = styled.span`
  ${shimmerBase}
  margin-left: auto;
  width: 28px;
  height: 20px;
  border-radius: 999px;
`

export const SkeletonMeta = styled.div`
  display: grid;
  gap: 7px;
  margin: 4px 0;
`

export const SkeletonFooter = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding-top: 8px;
  border-top: 1px solid rgba(16, 63, 54, 0.06);
`

export const SkeletonChip = styled.span`
  ${shimmerBase}
  width: 76px;
  height: 22px;
  border-radius: 999px;
`

export const SkeletonButton = styled.span`
  ${shimmerBase}
  width: 88px;
  height: 30px;
  border-radius: 8px;
`

/* ===== Shared Interactive Components ===== */

export type Navigation = {
  basePath: string
  hrefFor?: (path: string) => string
  navigate?: (path: string) => void
}

export function BoardLink({
  path,
  navigation,
  children,
}: {
  path: string
  navigation: Navigation
  children: ReactNode
}) {
  function follow(event: MouseEvent<HTMLAnchorElement>) {
    if (
      !navigation.navigate ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }

    event.preventDefault()
    navigation.navigate(path)
  }

  return (
    <StyledBoardLink
      className="rb-link"
      href={navigation.hrefFor?.(path) ?? appHref(navigation.basePath, path)}
      onClick={follow}
    >
      {children}
    </StyledBoardLink>
  )
}

export function SourceLink({ source, navigation }: { source: TaskSource; navigation: Navigation }) {
  return (
    <BoardLink path={sourcePath(source)} navigation={navigation}>
      К цитате ↗
    </BoardLink>
  )
}

const taskDate = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

export function DueDate({ value, overdue }: { value?: string | null; overdue: boolean }) {
  if (!value) return <span>Срок не указан</span>

  const date = new Date(`${value}T00:00:00Z`)
  return (
    <>
      <time dateTime={value}>{Number.isNaN(date.getTime()) ? value : taskDate.format(date)}</time>
      {overdue && (
        <StatusBadge className="rb-badge rb-badge-overdue" $tone="overdue">
          Просрочено
        </StatusBadge>
      )}
    </>
  )
}
