import { css } from '@emotion/react'
import styled from '@emotion/styled'
import { focusRing, tokens } from '@replica/ui'
import { rbFadeIn } from './keyframes.styles'
import { resolveTheme, transient } from './themeTokens'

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
