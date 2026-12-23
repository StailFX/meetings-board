import styled from '@emotion/styled'
import { tokens } from '@replica/ui'
import { shimmerBase } from './skeleton.styles'
import { transient } from './themeTokens'

export const SkeletonDot = styled.span`
  ${shimmerBase}
  width: 10px;
  height: 10px;
  border-radius: ${tokens.radius.pill};
`

export const SkeletonLine = styled('span', transient)<{ $width?: string; $height?: number }>`
  ${shimmerBase}
  width: ${({ $width }) => $width ?? '100%'};
  height: ${({ $height }) => $height ?? 12}px;
  border-radius: ${tokens.radius.xs};
`

export const SkeletonPill = styled.span`
  ${shimmerBase}
  margin-left: auto;
  width: 28px;
  height: 20px;
  border-radius: ${tokens.radius.pill};
`

export const SkeletonChip = styled.span`
  ${shimmerBase}
  width: 76px;
  height: 22px;
  border-radius: ${tokens.radius.pill};
`

export const SkeletonButton = styled.span`
  ${shimmerBase}
  width: 88px;
  height: 30px;
  border-radius: 8px;
`
