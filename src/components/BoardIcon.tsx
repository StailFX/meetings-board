const iconPaths = {
  inbox: 'M3 13 6 5h12l3 8v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM3 13h5l2 3h4l2-3h5',
  check: 'm4 12 5 5L20 6',
  decline: 'M6 6l12 12M6 18 18 6',
  reset: 'M4 10a8 8 0 1 1 2 8M4 4v6h6',
  start: 'M4 12h16m-7-7 7 7-7 7',
  quote: 'M4 6h6v6l-4 6H4l2-6H4zM14 6h6v6l-4 6h-2l2-6h-2z',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
}

export function BoardIcon({ name }: { name: keyof typeof iconPaths }) {
  return (
    <svg
      width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    >
      <path d={iconPaths[name]} />
    </svg>
  )
}
