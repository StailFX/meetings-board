import { keyframes } from '@emotion/react'

export const rbFadeIn = keyframes`
  from { opacity: 0.8; }
  to { opacity: 1; }
`

export const rbShimmer = keyframes`
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
`

export const rbBarWave = keyframes`
  0%, 100% {
    transform: scaleY(1);
  }
  50% {
    transform: scaleY(0.55);
  }
`
