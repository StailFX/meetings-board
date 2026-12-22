import styled from '@emotion/styled'
import { tokens } from '@replica/ui'
import { rbBarWave } from './boardGlobal.styles'
import { resolveTheme, transient } from './themeTokens'

export const StandaloneShell = styled.main`
  box-sizing: border-box;
  min-height: 100vh;
  min-width: 0;
  overflow-x: clip;
  background: ${({ theme }) => resolveTheme(theme).bg};
  color: ${({ theme }) => resolveTheme(theme).ink};
  font: 15px/1.5 ${({ theme }) => resolveTheme(theme).fonts.sans};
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
  background: ${({ theme }) => resolveTheme(theme).pine};
  background-image: linear-gradient(135deg, ${({ theme }) => resolveTheme(theme).pineDeep} 0%, ${({ theme }) => resolveTheme(theme).pine} 100%);
  border-bottom: 1px solid rgba(216, 246, 162, 0.16);
  box-shadow: 0 4px 16px rgba(9, 34, 29, 0.16);
  color: ${tokens.color.surface};

  a:focus-visible {
    outline: 3px solid ${({ theme }) => resolveTheme(theme).lime};
    outline-offset: 3px;
    border-radius: ${tokens.radius.xs};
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
  color: ${tokens.color.surface};
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.2;
  text-decoration: none;
  transition: color 0.18s ease;

  &:hover {
    color: ${({ theme }) => resolveTheme(theme).lime};
  }

  &:hover .rb-mark-bar,
  &:focus-visible .rb-mark-bar {
    animation: ${rbBarWave} 0.65s cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  &:hover .rb-mark-bar-1, &:focus-visible .rb-mark-bar-1 { animation-delay: 0ms; }
  &:hover .rb-mark-bar-2, &:focus-visible .rb-mark-bar-2 { animation-delay: 75ms; }
  &:hover .rb-mark-bar-3, &:focus-visible .rb-mark-bar-3 { animation-delay: 150ms; }
  &:hover .rb-mark-bar-4, &:focus-visible .rb-mark-bar-4 { animation-delay: 225ms; }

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
  border-radius: ${tokens.radius.pill};
  background: ${({ theme }) => resolveTheme(theme).lime};
  transform-origin: center;
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease;
`

export const ActorLabel = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
  color: ${tokens.color.pineSoft};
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
    background: ${({ theme }) => resolveTheme(theme).pineHover};
    border: 1px solid rgba(216, 246, 162, 0.28);
    color: ${tokens.color.surface};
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
