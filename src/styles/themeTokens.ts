import { createMfeThemePalette, mfePalette, tokens } from '@replica/ui'

const base = createMfeThemePalette({
  colors: {
    bg: '#f6f7f1',
    inkSoft: '#2e4a43',
    lane: '#eef2ea',
    line: '#d5dfd4',
    lineStrong: '#cfd9d2',
  },
  radii: {
    md: '13px',
    lg: '16px',
  },
  shadows: {
    sm: '0 1px 2px rgba(16, 63, 54, 0.05), 0 4px 12px rgba(16, 63, 54, 0.04)',
    card: '0 1px 2px rgba(16, 63, 54, 0.05), 0 4px 12px rgba(16, 63, 54, 0.04)',
    cardHover: '0 8px 22px rgba(16, 63, 54, 0.09), 0 2px 6px rgba(16, 63, 54, 0.05)',
    detail: '0 2px 6px rgba(16, 63, 54, 0.05), 0 12px 28px rgba(16, 63, 54, 0.06)',
  },
  fonts: {
    mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  },
})

export const boardTheme = {
  pine: mfePalette.pine,
  pineHover: mfePalette.pineHover,
  pineDeep: mfePalette.pineDeep,
  pineSoft: mfePalette.pineSoft,
  lime: mfePalette.lime,
  bg: base.bg,
  surface: mfePalette.surface,
  surfaceSoft: mfePalette.surfaceSoft,
  ink: mfePalette.ink,
  muted: mfePalette.muted,
  coral: mfePalette.coral,
  coralSoft: mfePalette.coralSoft,
  amber: mfePalette.amber,
  amberSoft: mfePalette.amberSoft,
  success: mfePalette.success,
  inkSoft: base.inkSoft,
  lane: base.lane,
  line: base.line,
  lineStrong: base.lineStrong,
  lineSoft: tokens.color.line,
  radii: base.radii,
  spacing: {
    compactCard: '15px',
    detailCard: 'clamp(16px, 3vw, 24px)',
    cardSection: '12px',
  },
  shadows: base.shadows,
  fonts: base.fonts,
} as const

export type BoardTheme = typeof boardTheme

declare module '@emotion/react' {
  export interface Theme extends BoardTheme {}
}

export function resolveTheme(theme?: Partial<BoardTheme> | null): BoardTheme {
  if (!theme || typeof theme.pine !== 'string') return boardTheme
  return {
    ...boardTheme,
    ...theme,
    radii: { ...boardTheme.radii, ...theme.radii },
    spacing: { ...boardTheme.spacing, ...theme.spacing },
    shadows: { ...boardTheme.shadows, ...theme.shadows },
    fonts: { ...boardTheme.fonts, ...theme.fonts },
  }
}

export const transient = {
  shouldForwardProp: (prop: string) => !prop.startsWith('$'),
}
