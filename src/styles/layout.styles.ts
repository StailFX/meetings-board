import styled from '@emotion/styled'
import { tokens } from '@replica/ui'
import { resolveTheme, transient } from './themeTokens'

export const BoardSection = styled('section', transient)<{ $embedded?: boolean }>`
  box-sizing: border-box;
  min-width: 0;
  container: board / inline-size;
  padding: ${({ $embedded }) => ($embedded ? '0' : 'clamp(16px, 3vw, 32px)')};
  background: ${({ $embedded, theme }) => ($embedded ? 'transparent' : resolveTheme(theme).bg)};
  color: ${({ theme }) => resolveTheme(theme).ink};
  font: 15px/1.5 ${({ theme }) => resolveTheme(theme).fonts.sans};

  *, *::before, *::after { box-sizing: inherit; }
  h1, h2, h3 { margin: 0; line-height: 1.22; }
  h1 {
    font-size: var(--replica-page-title, ${tokens.font.pageTitle});
    font-weight: 700;
    line-height: 1.12;
    letter-spacing: -0.045em;
  }
  h2 { font-size: 20px; line-height: 1.25; font-weight: 700; letter-spacing: -0.03em; }
  h3 { font-size: 16px; font-weight: 650; letter-spacing: -0.01em; }
  p { margin: 0; }
  & .rb-button:active:not(:disabled, [aria-disabled='true']) { transform: scale(0.985); }
`

export const BoardHeader = styled.header`
  display: grid;
  gap: 8px;
  margin-bottom: 24px;
  @container board (max-width: 600px) { margin-bottom: 16px; }
`

export const HeaderRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
`

export const Eyebrow = styled.p`
  color: ${({ theme }) => resolveTheme(theme).muted};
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
  color: ${({ theme }) => resolveTheme(theme).muted};
`

export const MutedSpan = styled.span`
  color: ${({ theme }) => resolveTheme(theme).muted};
`
