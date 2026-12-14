// Stroke icons that inherit text colour, for UI that changes colour on hover/theme.
const PATHS = {
  chevronRight: 'M5.25 3.5L8.75 7L5.25 10.5',
  arrowRight: 'M2.91667 7H11.0833M7.58333 10.5L11.0833 7L7.58333 3.5',
  arrowUpRight: 'M4.08333 9.91667L9.91667 4.08333M9.91667 8.75V4.08333H5.25',
  close: 'M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5',
  menu: 'M2.91667 5.25H11.0833M2.91667 8.75H11.0833',
} as const

export type IconName = keyof typeof PATHS

export default function Icon({ name, size = 14 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
