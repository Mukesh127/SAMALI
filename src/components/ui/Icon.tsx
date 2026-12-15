// Stroke icons that inherit text colour, for UI that changes colour on hover/theme.
const PATHS = {
  chevronRight: 'M5.25 3.5L8.75 7L5.25 10.5',
  arrowRight: 'M2.91667 7H11.0833M7.58333 10.5L11.0833 7L7.58333 3.5',
  arrowUpRight: 'M4.08333 9.91667L9.91667 4.08333M9.91667 8.75V4.08333H5.25',
  close: 'M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5',
  menu: 'M2.91667 5.25H11.0833M2.91667 8.75H11.0833',
  chevronLeft: 'M8.75 3.5L5.25 7L8.75 10.5',
  chevronsLeft: 'M7 3.5L3.5 7L7 10.5M10.5 3.5L7 7L10.5 10.5',
  chevronsRight: 'M3.5 3.5L7 7L3.5 10.5M7 3.5L10.5 7L7 10.5',
  grid: 'M2 2H6V6H2ZM8 2H12V6H8ZM2 8H6V12H2ZM8 8H12V12H8Z',
  user: 'M7 6.5A2.25 2.25 0 1 0 7 2A2.25 2.25 0 0 0 7 6.5ZM2.5 12C2.5 9.8 4.5 8.25 7 8.25S11.5 9.8 11.5 12',
  history: 'M7 12.5A5.5 5.5 0 1 0 7 1.5A5.5 5.5 0 0 0 7 12.5ZM7 4V7L9 8.25',
  message: 'M2 2.5H12V9.5H6.5L3.5 12V9.5H2Z',
  bell: 'M3.5 9.5V6.25A3.5 3.5 0 0 1 10.5 6.25V9.5L11.5 10.75H2.5ZM5.75 12.5H8.25',
  logout: 'M5.5 2.25H2.5V11.75H5.5M9 4.5L11.5 7L9 9.5M11.5 7H5.5',
  download: 'M7 2V8.75M4.25 6.25L7 9L9.75 6.25M2.5 11.75H11.5',
  eye: 'M1.25 7C1.25 7 3.25 3 7 3S12.75 7 12.75 7S10.75 11 7 11S1.25 7 1.25 7ZM7 8.5A1.5 1.5 0 1 0 7 5.5A1.5 1.5 0 0 0 7 8.5Z',
  file: 'M3.5 1.75H8L10.5 4.25V12.25H3.5ZM8 1.75V4.25H10.5',
  check: 'M3 7.25L5.75 10L11 4.5',
} as const

export type IconName = keyof typeof PATHS

export default function Icon({ name, size = 14 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
