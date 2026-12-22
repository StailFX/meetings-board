import styled from '@emotion/styled'
import { tokens } from '@replica/ui'
import { resolveTheme } from './themeTokens'

export const ReasonBox = styled.div`
  && { margin: 12px 0 0; }
  padding: 10px 12px;
  border-radius: ${tokens.radius.sm};
  background: ${tokens.color.coralSoft};
  border: 1px solid #f0cfc0;
  color: #7b2d18;
  font-size: 13px;
  line-height: 1.45;
`

export const NotePreview = styled.div`
  && { margin: 12px 0 0; }
  padding: 10px 12px;
  border-radius: ${tokens.radius.sm};
  background: ${({ theme }) => resolveTheme(theme).surfaceSoft};
  border: 1px solid ${({ theme }) => resolveTheme(theme).line};
  color: ${({ theme }) => resolveTheme(theme).inkSoft};
  font-size: 13px;
  line-height: 1.45;
  white-space: pre-wrap;
`

export const QuoteBlock = styled.blockquote`
  margin: 16px 0;
  padding: 16px;
  background: ${({ theme }) => resolveTheme(theme).lane};
  border: 1px solid ${tokens.color.line};
  border-left: 4px solid ${({ theme }) => resolveTheme(theme).pine};
  border-radius: 0 ${tokens.radius.md} ${tokens.radius.md} 0;
  color: ${({ theme }) => resolveTheme(theme).ink};
  font-family: ${({ theme }) => resolveTheme(theme).fonts.serif};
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

  dt { color: ${({ theme }) => resolveTheme(theme).muted}; font-size: 12px; font-weight: 550; }
  dd {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    align-items: center;
    color: ${({ theme }) => resolveTheme(theme).ink};
    font-weight: 500;
  }
`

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
