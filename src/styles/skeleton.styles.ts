import { css } from '@emotion/react'
import styled from '@emotion/styled'
import { tokens } from '@replica/ui'
import { rbShimmer } from './keyframes.styles'
import { resolveTheme } from './themeTokens'

export const shimmerBase = css`
  display: block;
  background: linear-gradient(90deg, ${tokens.color.track} 25%, ${tokens.color.bg} 50%, ${tokens.color.track} 75%);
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
  background: ${({ theme }) => resolveTheme(theme).lane};
  border: 1px solid ${tokens.color.line};
  border-radius: ${({ theme }) => resolveTheme(theme).radii.lg};
`

export const SkeletonLaneHead = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 10px;
  border-bottom: 1px solid ${tokens.color.line};
`

export const SkeletonCard = styled.div`
  display: grid;
  gap: 10px;
  padding: 16px;
  background: ${({ theme }) => resolveTheme(theme).surface};
  border: 1px solid ${tokens.color.line};
  border-radius: ${({ theme }) => resolveTheme(theme).radii.md};
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.card};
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
  border-top: 1px solid ${tokens.color.line};
`
