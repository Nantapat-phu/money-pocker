const PATHS = {
  plus: 'M12 5v14M5 12h14',
  bell: 'M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2.2 2.2 0 0 0 4 0',
  close: 'M7 7l10 10M17 7L7 17',
  home: 'M4.5 11.5L12 5l7.5 6.5V19.5h-5v-5h-5v5h-5z',
  list: 'M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01',
  target: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  menu: 'M5 7h14M5 12h14M5 17h14',
  calendar: 'M5 6.5h14v13H5zM5 10.5h14M9 4v4M15 4v4',
  left: 'M14 6l-6 6 6 6',
  right: 'M10 6l6 6-6 6',
  down: 'M6 9l6 6 6-6',
  upload: 'M12 16V5M7.5 9.5L12 5l4.5 4.5M5 15.5V19h14v-3.5',
  download: 'M12 5v11M7.5 11.5L12 16l4.5-4.5M5 15.5V19h14v-3.5',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4 4',
  clock: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 8v4.5l3 2',
  play: 'M9 6.5v11l8-5.5z',
  pause: 'M9.5 7v10M14.5 7v10',
  edit: 'M5 19l.9-3.6L15.6 5.7a1.8 1.8 0 0 1 2.6 2.6L8.6 18.1z',
  info: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM10.2 11h2.05v5.1M10 16.15h4.4M11.5 8a.45.45 0 1 0 .9 0 .45.45 0 1 0-.9 0z',
  check: 'M5.5 12.5l4.5 4.5 8.5-10',
} as const
export type IconName = keyof typeof PATHS

export const Icon = ({ name }: { name: IconName }) => (
  <svg className="icon" aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={PATHS[name]} />
  </svg>
)
