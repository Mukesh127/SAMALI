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
  image: string
  href: string
  menuLinks: MenuLink[]
}

export const applications: Application[] = [
  {
    slug: 'stira',
    name: 'STIRA',
    fullName: 'Stationery Inventory Interface for Record and Allocation',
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
    image: aebasPhoto,
    href: '/apps/aebas',
    menuLinks: [{ label: 'View my attendance', to: '/apps/aebas/attendance' }],
  },
]

interface SlideBase {
  id: string
  tab: string
  /** Hide the slide automatically after this moment (ISO 8601) */
  showUntil?: string
}

/**
 * Photo slide with a one-sentence statement over the image, rendered as
 * "<lead> <body> — <emphasis>" with lead and emphasis in white, plus one button.
 */
export interface ContentSlide extends SlideBase {
  kind: 'content'
  lead: string
  body: string
  emphasis: string
  image: string
  cta: MenuLink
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

const appSlide = (app: Application, body: string, emphasis: string): ContentSlide => ({
  kind: 'content',
  id: app.slug,
  tab: app.name,
  lead: app.name,
  body,
  emphasis,
  image: app.image,
  cta: { label: `Open ${app.name}`, to: app.href },
})

const [stira, milan, midas, aebas] = applications

const allHeroSlides: HeroSlide[] = [
  {
    kind: 'content',
    id: 'samali',
    tab: 'SAMALI',
    lead: 'SAMALI',
    body: 'is the Suite of Software Applications for Ministry’s Administration, Liaisoning and Interaction',
    emphasis: 'one place to request, book, track and record.',
    image: heroNorthBlock,
    cta: { label: 'Open SAMALI', to: '/login' },
  },
  appSlide(
    stira,
    'is the Stationery Inventory Interface for Record and Allocation',
    'raise a requisition, return what you don’t need and track every request.',
  ),
  appSlide(
    milan,
    'is the Meeting Information, Location and Arrangement system',
    'book a room for a physical or hybrid meeting and manage your bookings.',
  ),
  appSlide(
    midas,
    'is the Management Interface for Information on Digital Application Assets and Systems',
    'every system tracked, from hardware and network to security setup.',
  ),
  appSlide(
    aebas,
    'is the Aadhaar Enabled Biometric Attendance System',
    'view your attendance with the same SAMALI login.',
  ),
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
