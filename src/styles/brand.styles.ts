import styled from '@emotion/styled'
import { tokens } from '@replica/ui'
import { resolveTheme, transient } from './themeTokens'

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
