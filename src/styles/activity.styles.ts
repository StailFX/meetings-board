import styled from '@emotion/styled'
import { tokens } from '@replica/ui'
import { resolveTheme } from './themeTokens'

export const ActivitySection = styled.section`
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid ${tokens.color.line};
  display: grid;
  gap: 10px;

  h4 {
    margin: 0;
    font-size: 13px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: ${({ theme }) => resolveTheme(theme).muted};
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
    border-radius: ${tokens.radius.sm};
    background: ${({ theme }) => resolveTheme(theme).surfaceSoft};
    border: 1px solid ${tokens.color.track};
    font-size: 13px;
    color: ${({ theme }) => resolveTheme(theme).ink};
  }

  time { font-size: 12px; color: ${({ theme }) => resolveTheme(theme).muted}; }
`

export const TrackerFallback = styled.div`
  display: grid;
  gap: 8px;
  margin-top: 16px;
  padding: 16px;
  min-width: 0;
  border-radius: ${tokens.radius.md};
  background: ${({ theme }) => resolveTheme(theme).surfaceSoft};
  border: 1px solid ${({ theme }) => resolveTheme(theme).line};
`

export const TrackerFallbackTitle = styled.p`
  color: ${({ theme }) => resolveTheme(theme).pine};
  font-size: 12.5px;
  font-weight: 650;
`
