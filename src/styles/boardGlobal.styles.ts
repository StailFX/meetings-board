import { css } from '@emotion/react'
import { boardTheme } from './themeTokens'

export const boardGlobalStyles = css`
  body.rb-standalone-body,
  body:has(.rb-standalone-shell) {
    margin: 0;
    background: ${boardTheme.bg};
  }

  .replica-board .rb-pending,
  .replica-board .rb-column,
  .replica-board .rb-rejected,
  .replica-board .rb-card {
    position: relative;
  }

  .replica-board .rb-pending:has([aria-expanded='true']),
  .replica-board .rb-column:has([aria-expanded='true']),
  .replica-board .rb-rejected:has([aria-expanded='true']) {
    z-index: 15;
  }

  .replica-board .rb-card:focus-within,
  .replica-board .rb-card:has([aria-expanded='true']) {
    content-visibility: visible;
  }

  .replica-board .rb-card:has([aria-expanded='true']) {
    z-index: 10;
    opacity: 1;
  }

  .replica-board .rb-actions {
    min-width: 0;
  }

  .replica-board .rb-assignment {
    display: flex;
    flex: 1 1 100%;
    flex-wrap: wrap;
    min-width: 0;
    max-width: 100%;
    gap: 8px;
    color: ${boardTheme.muted};
    font-size: 13px;

    > span,
    .rb-assignment-select {
      flex: 1 1 100%;
      min-width: 0;
      max-width: 100%;
    }
  }

  @container task (max-width: 300px) {
    .replica-board .rb-actions [role='combobox'] {
      min-height: 44px;
    }

    .replica-board .rb-actions button:not([role='combobox']) {
      flex: 1 1 100%;
      min-width: 0;
      min-height: 44px;
      white-space: normal;
      overflow-wrap: anywhere;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .rb-standalone-shell,
    .rb-standalone-shell *,
    .rb-standalone-shell *::before,
    .rb-standalone-shell *::after,
    .replica-board,
    .replica-board *,
    .replica-board *::before,
    .replica-board *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }

    .rb-button:active:not(:disabled),
    .rb-back .rb-link:hover {
      transform: none !important;
    }
  }
`
