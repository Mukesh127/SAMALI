import heroNorthBlock from '../assets/images/hero-north-block.jpg'
import stiraPhoto from '../assets/images/app-stira.jpg'
import milanPhoto from '../assets/images/app-milan.jpg'
import midasPhoto from '../assets/images/app-midas.jpg'
import aebasPhoto from '../assets/images/app-aebas.jpg'

export interface MenuLink {
  label: string
  to: string
}

export interface Application {
  slug: string
  name: string
  fullName: string
  tagline: string
  image: string
  href: string
  menuLinks: MenuLink[]
}

export const applications: Application[] = [
  {
    slug: 'stira',
    name: 'STIRA',
    fullName: 'Stationery Inventory Interface for Record and Allocation',
    tagline: 'Request stationery. Return what you don’t need.',
    image: stiraPhoto,
    href: '/apps/stira',
    menuLinks: [
      { label: 'Raise a requisition', to: '/apps/stira/requisition' },
      { label: 'Return an issued item', to: '/apps/stira/return' },
      { label: 'Track my requests', to: '/apps/stira/requests' },
    ],
  },
  {
    slug: 'milan',
    name: 'MILAN',
    fullName: 'Meeting Information, Location and Arrangement',
    tagline: 'Book a room — physical or hybrid.',
    image: milanPhoto,
    href: '/apps/milan',
    menuLinks: [
      { label: 'Book a meeting room', to: '/apps/milan/book' },
      { label: 'Request a hybrid meeting', to: '/apps/milan/hybrid' },
      { label: 'My bookings', to: '/apps/milan/bookings' },
    ],
  },
  {
    slug: 'midas',
    name: 'MIDAS',
    fullName: 'Management Interface for Information on Digital Application Assets and Systems',
    tagline: 'Every system, tracked to security setup.',
    image: midasPhoto,
    href: '/apps/midas',
    menuLinks: [
      { label: 'Request a system', to: '/apps/midas/request' },
      { label: 'Track installation', to: '/apps/midas/installation' },
      { label: 'My assigned assets', to: '/apps/midas/assets' },
    ],
  },
  {
    slug: 'aebas',
    name: 'AEBAS',
    fullName: 'Aadhaar Enabled Biometric Attendance System',
    tagline: 'Your attendance, same login.',
    image: aebasPhoto,
    href: '/apps/aebas',
    menuLinks: [{ label: 'View my attendance', to: '/apps/aebas/attendance' }],
  },
]

export const accessLinks: MenuLink[] = [
  { label: 'Register on SAMALI', to: '/register' },
  { label: 'Login with Parichay', to: '/login/parichay' },
  { label: 'Login with SAMALI ID', to: '/login' },
  { label: 'Registration status', to: '/registration-status' },
]

interface SlideBase {
  id: string
  tab: string
  /** Hide the slide automatically after this moment (ISO 8601) */
  showUntil?: string
}

/** Photo slide: SAMALI headline, lede and CTAs are rendered over the image */
export interface ContentSlide extends SlideBase {
  kind: 'content'
  eyebrow: string
  title: [string, string]
  lede: string
  image: string
  caption?: string
  // Secondary CTA; the primary CTA is always "Login with Parichay"
  link: MenuLink
}

/**
 * Finished artwork (text baked in), shown whole and uncropped. Artwork size:
 * desktop 1440 × 840 ratio (upload 2880 × 1680), mobile 390 × 760 ratio (upload 1170 × 2280).
 * Files live in public/banners/.
 */
export interface BannerSlide extends SlideBase {
  kind: 'banner'
  /** Everything the artwork says, for screen readers */
  alt: string
  desktopImage: string
  mobileImage?: string
  href?: string
}

export type HeroSlide = ContentSlide | BannerSlide

const appSlide = (app: Application, title: [string, string], lede: string): ContentSlide => ({
  kind: 'content',
  id: app.slug,
  tab: app.name,
  eyebrow: `${app.name} · ${app.fullName}`,
  title,
  lede,
  image: app.image,
  link: { label: `Open ${app.name}`, to: app.href },
})

const [stira, milan, midas, aebas] = applications

const allHeroSlides: HeroSlide[] = [
  {
    kind: 'content',
    id: 'samali',
    tab: 'SAMALI',
    eyebrow: 'Ministry of Statistics & Programme Implementation',
    title: ['One login.', 'Every office service.'],
    lede: 'STIRA, MILAN, MIDAS and AEBAS — as per your role.',
    image: heroNorthBlock,
    caption: 'North Block, Raisina Hill — New Delhi',
    link: { label: 'Use SAMALI ID', to: '/login' },
  },
  {
    kind: 'banner',
    id: 'mann-ki-baat-dec-2026',
    tab: 'Mann Ki Baat',
    alt: 'Share your ideas and suggestions with the PM for Mann Ki Baat on 27 December 2026. Click here or dial 1800 11 7800 (toll-free).',
    desktopImage: '/banners/mann-ki-baat-desktop.jpg',
    mobileImage: '/banners/mann-ki-baat-mobile.jpg',
    // TODO: confirm the official submission link
    href: undefined,
    showUntil: '2026-12-27T23:59:59+05:30',
  },
  appSlide(stira, ['Stationery,', 'on request.'], 'Raise a requisition, return an issued item and track your requests.'),
  appSlide(milan, ['Book a room.', 'Physical or hybrid.'], 'Book a meeting room, request a hybrid meeting and manage your bookings.'),
  appSlide(midas, ['Every system,', 'tracked & secured.'], 'Request a system, track its installation and see your assigned assets.'),
  appSlide(aebas, ['Your attendance,', 'same login.'], 'View your attendance with the same SAMALI login.'),
]

// Evaluated on page load; expired banners drop out of the slider.
export const heroSlides = allHeroSlides.filter(
  (slide) => !slide.showUntil || Date.now() <= Date.parse(slide.showUntil),
)

export const accessSteps = [
  { title: 'Register', body: 'with your official details and documents.' },
  { title: 'Get approved', body: 'by the Super Admin, as per your designation.' },
  { title: 'Sign in', body: 'with Parichay or your SAMALI ID.' },
]
