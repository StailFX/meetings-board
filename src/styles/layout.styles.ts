import { css } from '@emotion/react'
import styled from '@emotion/styled'
import { focusRing, tokens } from '@replica/ui'
import { rbFadeIn } from './boardGlobal.styles'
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

export const StyledBoardLink = styled.a`
  color: ${({ theme }) => resolveTheme(theme).pine};
  font-size: 13.5px;
  font-weight: 600;
  text-decoration: underline;
  text-decoration-color: rgba(16, 63, 54, 0.35);
  text-underline-offset: 0.2em;
  transition: color 0.15s ease, text-decoration-color 0.15s ease;

  &:hover {
    color: ${({ theme }) => resolveTheme(theme).pineHover};
    text-decoration-color: currentColor;
  }
  &:focus-visible { ${focusRing}; border-radius: 4px; }
`

export const BackRow = styled.p`
  && { margin-bottom: 16px; }
  .rb-link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 6px 12px;
    border-radius: ${tokens.radius.pill};
    background: rgba(255, 255, 255, 0.82);
    border: 1px solid ${tokens.color.line};
    text-decoration: none;
    font-size: 13.5px;
    transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.15s ease;

    &:hover {
      background: ${tokens.color.surface};
      border-color: ${tokens.color.lineStrong};
      transform: translateX(-2px);
    }
  }
`

export const panelBase = css`
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 20px;
  .rs-stage & { animation: none; }
  animation: ${rbFadeIn} 160ms ease-out;

  @container board (max-width: 600px) { padding: 16px; margin-bottom: 16px; }
  > .rb-section-title { margin-bottom: 16px; }
  p + button { margin-top: 12px; }
`

export const Panel = styled.div`
  ${panelBase}
  border: 1px solid ${tokens.color.line};
  background: ${({ theme }) => resolveTheme(theme).surface};
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.sm};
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
  border: 1px solid ${({ $error }) => ($error ? '#d99f96' : tokens.color.line)};
  border-left: 4px solid ${({ theme, $error }) => ($error ? resolveTheme(theme).coral : resolveTheme(theme).pine)};
  background: ${({ theme, $error }) => ($error ? resolveTheme(theme).coralSoft : resolveTheme(theme).pineSoft)};
  color: ${({ theme, $error }) => ($error ? resolveTheme(theme).coral : resolveTheme(theme).pine)};
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.sm};
  font-weight: 550;
`
