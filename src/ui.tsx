import { css } from '@emotion/react'
import { ActionPill } from '@replica/ui'
import styled from '@emotion/styled'
import type { MouseEvent, ReactNode } from 'react'
import { appHref, sourcePath, type TaskSource } from './board'
import { rbBarWave, rbFadeIn, rbShimmer } from './theme'

const transient = {
  shouldForwardProp: (prop: string) => !prop.startsWith('$'),
}

const iconPaths = {
  inbox: 'M3 13 6 5h12l3 8v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM3 13h5l2 3h4l2-3h5',
  check: 'm4 12 5 5L20 6',
  decline: 'M6 6l12 12M6 18 18 6',
  reset: 'M4 10a8 8 0 1 1 2 8M4 4v6h6',
  start: 'M4 12h16m-7-7 7 7-7 7',
  quote: 'M4 6h6v6l-4 6H4l2-6H4zM14 6h6v6l-4 6h-2l2-6h-2z',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
}

export function BoardIcon({ name }: { name: keyof typeof iconPaths }) {
  return (
    <svg
      width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    >
      <path d={iconPaths[name]} />
    </svg>
  )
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

export const ActorLabel = styled.div`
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

export const ActorControl = styled.div`
  & [role="combobox"] {
    min-height: 36px;
    background: #1a4b41;
    border: 1px solid #487368;
    color: #fff;
  }

  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 100%;

  @media (max-width: 480px) {
    gap: 6px;
  }
`

/* ===== Board Section & Typography ===== */

export const BoardSection = styled('section', transient)<{ $embedded?: boolean }>`
  box-sizing: border-box;
  min-width: 0;
  container: board / inline-size;
  padding: ${({ $embedded }) => ($embedded ? '0' : 'clamp(16px, 3vw, 32px)')};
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
    font-size: var(--replica-page-title, clamp(26px, 2.5vw, 32px));
    font-weight: 700;
    line-height: 1.12;
    letter-spacing: -0.045em;
  }

  h2 {
    font-size: 20px;
    line-height: 1.25;
    font-weight: 700;
    letter-spacing: -0.03em;
  }

  h3 {
    font-size: 16px;
    font-weight: 650;
    letter-spacing: -0.01em;
  }

  p {
    margin: 0;
  }

  & .rb-button:active:not(:disabled, [aria-disabled='true']) {
    transform: scale(0.985);
  }

  & :is(button, textarea, a):focus-visible {
    outline: 3px solid #2b6fb8;
    outline-offset: 2px;
    border-radius: 6px;
  }
`

export const BoardHeader = styled.header`
  display: grid;
  gap: 8px;
  margin-bottom: 24px;

  @container board (max-width: 600px) {
    margin-bottom: 16px;
  }
`

export const Eyebrow = styled.p`
  color: ${({ theme }) => theme.muted};
  text-transform: uppercase;
  letter-spacing: 0.12em;
  font-size: 11px;
  line-height: 1.4;
  font-weight: 700;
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
  gap: 8px;
  min-width: 0;
`

/* ===== Filter Toolbar ===== */

export const FilterToolbar = styled.div`
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: minmax(220px, 1.35fr) repeat(2, minmax(0, 1fr));
  align-items: end;
  gap: 14px 16px;
  margin-bottom: 20px;
  padding: 18px 24px 16px;
  background: ${({ theme }) => theme.surface};
  border: 1px solid rgba(16, 63, 54, 0.1);
  border-radius: 16px;
  box-shadow: ${({ theme }) => theme.shadows.sm};
  .rs-stage & { animation: none; }
  animation: ${rbFadeIn} 160ms ease-out;

  @container board (max-width: 800px) {
    padding: 16px;
    gap: 12px;
    margin-bottom: 16px;
    grid-template-columns: repeat(2, minmax(0, 1fr));

    > :first-child {
      grid-column: 1 / -1;
    }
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
  border-top: 1px solid rgba(16, 63, 54, 0.08);
`

export const FilterField = styled.div`
  display: grid;
  min-width: 0;
  gap: 8px;
`

export const FilterLabel = styled.span`
  color: ${({ theme }) => theme.ink};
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

  .rb-button {
    min-height: 40px;
    padding-inline: 8px;
  }
  .rb-button[aria-disabled='true'] {
    color: ${({ theme }) => theme.muted};
    background: transparent;
    border-color: transparent;
  }

  @container board (max-width: 800px) {
    grid-column: 1 / -1;
    justify-content: space-between;
    min-height: 0;
  }
`

export const VisibleChip = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  color: ${({ theme }) => theme.muted};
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
  padding: 24px;
  margin-bottom: 20px;
  .rs-stage & { animation: none; }
  animation: ${rbFadeIn} 160ms ease-out;

  @container board (max-width: 600px) {
    padding: 16px;
    margin-bottom: 16px;
  }

  > .rb-section-title {
    margin-bottom: 16px;
  }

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
`

export const FeedbackBanner = styled('div', transient)<{ $error?: boolean }>`
  ${panelBase}
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border: 1px solid ${({ $error }) => ($error ? '#d99f96' : 'rgba(16, 63, 54, 0.1)')};
  border-left: 4px solid ${({ theme, $error }) => ($error ? theme.coral : theme.pine)};
  background: ${({ $error }) => ($error ? '#fff5f3' : '#f4f9f2')};
  color: ${({ $error }) => ($error ? '#7d251d' : '#143a31')};
  box-shadow: ${({ theme }) => theme.shadows.sm};
  font-weight: 550;
`

export const SectionTitle = styled.h2`
  display: flex;
  align-items: center;
  gap: 8px;
  overflow-wrap: anywhere;
`

type ColumnTone = Exclude<LaneTone, 'pending'>
const laneDotStyles: Record<ColumnTone, ReturnType<typeof css>> = {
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

export const LaneDot = styled('span', transient)<{ $tone: ColumnTone }>`
  width: 9px;
  height: 9px;
  flex: 0 0 auto;
  border-radius: 999px;
  ${({ $tone }) => laneDotStyles[$tone]}
`

export const CountBadge = styled.span`
  margin-left: auto;
  flex: none;
  min-width: 24px;
  line-height: 22px;
  padding: 0 8px;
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
  padding: 16px;
  border: 1px solid #cfdfd4;
  background: #e5f1e7;

  .rb-section-title {
    color: ${({ theme }) => theme.pine};
    letter-spacing: -0.02em;
  }

  .rb-inbox {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    flex: none;
    color: ${({ theme }) => theme.lime};
    background: ${({ theme }) => theme.pine};
    border-radius: 10px;

    svg { width: 20px; height: 20px; }
  }

  .rb-count {
    margin-left: 0;
    background: ${({ theme }) => theme.surface};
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
  background: #faf9f6;
  border: 1px solid rgba(114, 96, 90, 0.18);
  box-shadow: ${({ theme }) => theme.shadows.sm};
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

    > :nth-child(2):last-child {
      grid-column: 1 / -1;
    }
  }
  align-content: start;
  gap: 12px;
  padding: 16px;
  background: ${({ theme, $dragOver }) => ($dragOver ? '#e6f1e6' : theme.lane)};
  border: 1px solid ${({ $dragOver }) => ($dragOver ? '#2b7548' : 'rgba(16, 63, 54, 0.08)')};
  border-radius: 16px;
  min-width: 0;
  .rs-stage & { animation: none; }
  animation: ${rbFadeIn} 160ms ease-out;
  transition: background 140ms ease, border-color 140ms ease;

  .rb-section-title {
    grid-column: 1 / -1;
    padding-bottom: 12px;
    border-bottom: 1px solid rgba(16, 63, 54, 0.08);
  }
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
    border-radius: 999px;
    border: 1px solid #d1dcd0;
    background: #ffffff;
    color: #2c433b;
    cursor: pointer;
    transition: background 140ms ease, border-color 140ms ease, color 140ms ease;
  }

  button[aria-pressed='true'] {
    background: #13463c;
    border-color: #13463c;
    color: #f6faf6;
  }

  button:focus-visible {
    outline: 2px solid #2b7548;
    outline-offset: 2px;
  }
`

export const HeaderRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
`

export const ReasonBox = styled.div`
  && {
    margin: 12px 0 0;
  }
  padding: 10px 12px;
  border-radius: 10px;
  background: #fdf3ee;
  border: 1px solid #f0cfc0;
  color: #7b2d18;
  font-size: 13px;
  line-height: 1.45;
`

export const NotePreview = styled.div`
  && {
    margin: 12px 0 0;
  }
  padding: 10px 12px;
  border-radius: 10px;
  background: #f5f8f4;
  border: 1px solid #dfe8de;
  color: #2f463d;
  font-size: 13px;
  line-height: 1.45;
  white-space: pre-wrap;
`

export const ExternalBadge = styled.a`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 6px;
  background: #eef4ec;
  border: 1px solid #cfe0cb;
  color: #16493e;
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;

  &:hover {
    background: #e1ede0;
  }
`

export const ActivitySection = styled.section`
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid rgba(16, 63, 54, 0.1);
  display: grid;
  gap: 10px;

  h4 {
    margin: 0;
    font-size: 13px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: ${({ theme }) => theme.muted};
  }
`

export const ActivityList = styled.ol`
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;

  li {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 6px 12px;
    padding: 8px 12px;
    border-radius: 10px;
    background: #f8faf7;
    border: 1px solid #e6ede5;
    font-size: 13px;
    color: #223830;
  }

  time {
    font-size: 12px;
    color: ${({ theme }) => theme.muted};
  }
`

export const EditFormGrid = styled.form`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: ${({ theme }) => theme.spacing.cardSection};
  margin: 12px 0;

  .rb-tracker-fields {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
    align-items: start;
    > * { min-width: 0; width: 100%; }

    @container task (min-width: 540px) {
      grid-template-columns: minmax(180px, 1fr) minmax(0, 2fr);
    }
  }

  padding: 14px;
  border-radius: 12px;
  background: #f8faf7;
  border: 1px solid #dbe5da;
`

export const FormRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
`

export const ColumnEmpty = styled.p`
  padding: 16px;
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
  display: flex;
  flex-direction: column;
  container: task / inline-size;
  ${({ $detail }) =>
    !$detail &&
    css`
      content-visibility: auto;
      contain-intrinsic-size: auto 210px;
    `}
  padding: ${({ theme, $detail }) => ($detail ? theme.spacing.detailCard : theme.spacing.compactCard)};
  max-width: ${({ $detail }) => ($detail ? '780px' : 'none')};
  background: ${({ theme }) => theme.surface};
  border: 1px solid
    ${({ $pending }) => ($pending ? '#c8ddd0' : 'rgba(16, 63, 54, 0.1)')};
  border-radius: ${({ $detail }) => ($detail ? '16px' : '13px')};
  box-shadow: ${({ theme, $detail }) => ($detail ? theme.shadows.detail : theme.shadows.card)};
  opacity: ${({ $rejected }) => ($rejected ? 0.92 : 1)};
  transition: box-shadow 120ms ease, border-color 120ms ease;

  &:focus-within,
  &:hover {
    border-color: rgba(16, 63, 54, 0.24);
    box-shadow: ${({ theme }) => theme.shadows.cardHover};
  }

  h3 .rb-link {
    font: inherit;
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
        margin: 16px 0;
        grid-template-columns: auto minmax(0, 1fr);
        gap: 0;
        border-top: 1px solid rgba(16, 63, 54, 0.1);
      }

      .rb-task-meta dt,
      .rb-task-meta dd {
        padding: 12px 0;
        border-bottom: 1px solid rgba(16, 63, 54, 0.08);
      }

      .rb-task-meta dt {
        padding-right: 16px;
        font-size: 13px;
      }

      .rb-task-meta dd {
        font-size: 14px;
      }

      .rb-actions {
        border-top: 0;
        padding-top: 4px;
        gap: 8px;
      }
    `}
`

export const CompactTaskSummary = styled.div`
  display: grid;
  gap: 8px;
  margin: 6px 0 10px;
  color: ${({ theme }) => theme.muted};
  font-size: 13px;
  line-height: 1.4;

  .rb-due {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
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

  h3 {
    flex: 1 1 180px;
    min-width: 0;
    line-height: 1.32;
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
    background: #e5f1e7;
    color: #103f36;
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
  margin: 16px 0;
  padding: 16px;
  background: #f1f5e9;
  border: 1px solid rgba(16, 63, 54, 0.1);
  border-left: 4px solid ${({ theme }) => theme.pine};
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
  gap: 10px 12px;
  margin: 14px 0 16px;
  font-size: 13px;
  align-items: center;

  @media (max-width: 420px) {
    &&.rb-task-meta {
      grid-template-columns: minmax(0, 1fr);
      gap: 5px;
      dt { padding: 0; border: 0; }
      dd { padding: 0 0 10px; }
      dd + dt { margin-top: 8px; }
    }
  }

  @container task (min-width: 540px) {
    grid-template-columns: auto minmax(0, 1fr) auto minmax(0, 1fr);
  }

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
  gap: 10px;
  margin-top: auto;
  padding-top: 10px;

  > .rb-status-select {
    flex: 0 1 124px;
    min-width: 0;
    max-width: 100%;
  }
  > .rb-pending-note { flex-basis: 100%; }
  > .rb-status-select + .rb-source { padding-inline: 8px; }


  &:empty { display: none; }

  > .rb-button, > .rb-source {
    gap: 6px;
    min-height: 40px;
    padding: 8px 12px;
    border-radius: 10px;
    justify-content: center;
    font-size: 13px;
    white-space: normal;
    text-align: center;
    svg { flex: none; display: block; }
  }

  @container task (min-width: 440px) {
    > .rb-button, > .rb-source {
      flex: 0 0 auto;
    }
  }

  @container task (max-width: 439px) {
    > .rb-button, > .rb-source { flex: 1 1 auto; }
    > .rb-pending-note { flex-basis: 100%; }
    &:has(> button + button) > .rb-source:last-child { flex-basis: 100%; }
  }

  @container task (max-width: 232px) {
    > .rb-button, > .rb-source { flex-basis: 100%; }
  }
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
  padding: 16px;
  min-width: 0;
  border-radius: 12px;
  background: #f6f9f2;
  border: 1px solid #d1ddd0;
`

export const TrackerFallbackTitle = styled.p`
  color: ${({ theme }) => theme.pine};
  font-size: 12.5px;
  font-weight: 650;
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
  gap: 20px;
  margin-bottom: 20px;

  @container board (max-width: 920px) {
    gap: 16px;
    margin-bottom: 16px;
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
  pill,
  navigation,
  children,
}: {
  path: string
  pill?: boolean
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

  const href = navigation.hrefFor?.(path) ?? appHref(navigation.basePath, path)
  if (pill) {
    return (
      <ActionPill className="rb-source" leading={<BoardIcon name="quote" />} href={href} onClick={follow}>
        {children}
      </ActionPill>
    )
  }

  return (
    <StyledBoardLink
      className="rb-link"
      href={href}
      onClick={follow}
    >
      {children}
    </StyledBoardLink>
  )
}

export function SourceLink({ source, navigation }: { source: TaskSource; navigation: Navigation }) {
  return (
    <BoardLink pill path={sourcePath(source)} navigation={navigation}>
      К цитате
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
