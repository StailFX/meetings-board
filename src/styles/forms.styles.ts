import styled from '@emotion/styled'
import { tokens } from '@replica/ui'
import { resolveTheme } from './themeTokens'

export const EditFormGrid = styled.form`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: ${({ theme }) => resolveTheme(theme).spacing.cardSection};
  margin: 12px 0;
  padding: 14px;
  border-radius: ${tokens.radius.md};
  background: ${({ theme }) => resolveTheme(theme).surfaceSoft};
  border: 1px solid ${({ theme }) => resolveTheme(theme).line};

  .rb-tracker-fields {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
    align-items: start;
    > * { min-width: 0; width: 100%; }

    @container task (min-width: 540px) {
      grid-template-columns: minmax(180px, 1fr) minmax(0, 2fr);
    }
  }
`

export const FormRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
`
