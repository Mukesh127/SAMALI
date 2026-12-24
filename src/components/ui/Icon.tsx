// Stroke icons that inherit text colour, for UI that changes colour on hover/theme.
const PATHS = {
  chevronRight: 'M5.25 3.5L8.75 7L5.25 10.5',
  search: 'M6.25 10.5A4.25 4.25 0 1 0 6.25 2A4.25 4.25 0 0 0 6.25 10.5ZM9.4 9.4L12.25 12.25',
  print: 'M4 5V1.75H10V5M4 10.25H2V5H12V10.25H10M4 8.25H10V12.25H4Z',
  minus: 'M3.5 7H10.5',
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
  users: 'M5.25 6.5A2 2 0 1 0 5.25 2.5A2 2 0 0 0 5.25 6.5ZM1.5 11.5C1.5 9.6 3.2 8.25 5.25 8.25S9 9.6 9 11.5M9.25 2.6A2 2 0 0 1 9.25 6.4M10.75 8.5C11.9 8.9 12.5 10 12.5 11.5',
  lock: 'M3 6.5H11V12.25H3ZM4.75 6.5V4.5A2.25 2.25 0 0 1 9.25 4.5V6.5',
  shield: 'M7 1.75L11.5 3.5V7C11.5 9.6 9.6 11.6 7 12.25C4.4 11.6 2.5 9.6 2.5 7V3.5Z',
  layers: 'M7 1.75L12.25 4.5L7 7.25L1.75 4.5ZM1.75 7L7 9.75L12.25 7M1.75 9.5L7 12.25L12.25 9.5',
  plus: 'M7 2.5V11.5M2.5 7H11.5',
  pencil: 'M8.75 2.75L11.25 5.25L5 11.5H2.5V9ZM7.5 4L10 6.5',
  trash: 'M2.5 3.75H11.5M5.5 3.75V2.25H8.5V3.75M3.75 3.75L4.25 12H9.75L10.25 3.75',
  upload: 'M7 9.25V2.5M4.25 5.25L7 2.5L9.75 5.25M2.5 11.75H11.5',
} as const

export type IconName = keyof typeof PATHS

export default function Icon({ name, size = 14 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
