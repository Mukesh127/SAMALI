import { useRef, useState, type CSSProperties, type KeyboardEvent, type TouchEvent } from 'react'
import PillButton from '../../../components/ui/PillButton'
import UnderlineLink from '../../../components/ui/UnderlineLink'
import { heroSlides, type BannerSlide, type ContentSlide } from '../../../data/home'
import arrowRight from '../../../assets/icons/arrow-right.svg'
import pauseIcon from '../../../assets/icons/pause.svg'
import playIcon from '../../../assets/icons/play.svg'
import styles from './Hero.module.css'

const SLIDE_MS = 7000
const SWIPE_PX = 50
const pad = (n: number) => String(n).padStart(2, '0')

export default function Hero() {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const touchX = useRef<number | null>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const total = heroSlides.length
  const slide = heroSlides[index]

  const goTo = (i: number) => setIndex((i + total) % total)

  const onTabKey = (e: KeyboardEvent) => {
    const delta = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    let next: number | undefined
    if (delta) next = (index + delta + total) % total
    if (e.key === 'Home') next = 0
    if (e.key === 'End') next = total - 1
    if (next === undefined) return
    e.preventDefault()
    goTo(next)
    tabRefs.current[next]?.focus()
  }

  const onTouchStart = (e: TouchEvent) => {
    touchX.current = e.touches[0].clientX
  }

  const onTouchEnd = (e: TouchEvent) => {
    if (touchX.current === null) return
    const dx = e.changedTouches[0].clientX - touchX.current
    touchX.current = null
    if (Math.abs(dx) > SWIPE_PX) goTo(index + (dx < 0 ? 1 : -1))
  }

  return (
    <section
      className={`${styles.hero} ${slide.kind === 'banner' ? styles.onBanner : ''}`}
      aria-roledescription="carousel"
      aria-label="SAMALI highlights"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* Page heading; each slide's headline is an h2 so banner slides don't leave the page without an h1 */}
      <h1 className="visually-hidden">SAMALI — one login for every office service</h1>

      <div className={styles.media} aria-hidden="true">
        {heroSlides.map((s, i) =>
          s.kind === 'content' ? (
            <img
              key={s.id}
              src={s.image}
              alt=""
              className={`${styles.photo} ${i === index ? styles.active : ''}`}
              fetchPriority={i === 0 ? 'high' : 'low'}
              loading={i === 0 ? 'eager' : 'lazy'}
            />
          ) : null,
        )}
        <div className={styles.overlay} />
        <div className={styles.overlayBottom} />
      </div>

      <div className={`container ${styles.content}`}>
        <div
          id="hero-slide"
          role="tabpanel"
          aria-roledescription="slide"
          aria-label={`${index + 1} of ${total}`}
          aria-live={paused ? 'polite' : 'off'}
          className={slide.kind === 'banner' ? undefined : styles.copy}
        >
          {/* Keyed so the entrance animation replays on every slide change */}
          {slide.kind === 'banner' ? (
            <Banner key={slide.id} slide={slide} />
          ) : (
            <SlideCopy key={slide.id} slide={slide} />
          )}
        </div>

        <div className={styles.controls}>
          <div className={styles.controlsGroup}>
            <div className={styles.tabs} role="tablist" aria-label="Choose slide" onKeyDown={onTabKey}>
              {heroSlides.map((s, i) => (
                <button
                  key={s.id}
                  ref={(el) => { tabRefs.current[i] = el }}
                  type="button"
                  role="tab"
                  id={`hero-tab-${s.id}`}
                  aria-selected={i === index}
                  aria-controls="hero-slide"
                  tabIndex={i === index ? 0 : -1}
                  className={`${styles.tab} ${i === index ? styles.tabActive : ''}`}
                  onClick={() => goTo(i)}
                >
                  <span className={styles.tabTrack} aria-hidden="true">
                    {i === index && (
                      <span
                        key={`${s.id}-${index}`}
                        className={styles.tabProgress}
                        style={{
                          '--slide-ms': `${SLIDE_MS}ms`,
                          animationPlayState: paused ? 'paused' : 'running',
                        } as CSSProperties}
                        onAnimationEnd={() => goTo(index + 1)}
                      />
                    )}
                  </span>
                  <span className={styles.tabLabel}>
                    <span className={styles.tabIndex}>{pad(i + 1)}</span>
                    {s.tab}
                  </span>
                </button>
              ))}
            </div>

            <button
              type="button"
              className={styles.toggle}
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}
            >
              <img src={paused ? playIcon : pauseIcon} alt="" width={14} height={14} />
            </button>
          </div>

          {slide.kind === 'content' && slide.caption && <p className={styles.caption}>{slide.caption}</p>}
        </div>
      </div>
    </section>
  )
}

function SlideCopy({ slide }: { slide: ContentSlide }) {
  return (
    <div className={styles.copyInner}>
      <p className="eyebrow">{slide.eyebrow}</p>
      <h2 className={styles.title}>
        {slide.title[0]}
        <br />
        {slide.title[1]}
      </h2>
      <p className={styles.lede}>{slide.lede}</p>
      <div className={styles.ctas}>
        <PillButton to="/login/parichay" size="lg" icon={arrowRight}>
          Login with Parichay
        </PillButton>
        <UnderlineLink to={slide.link.to}>{slide.link.label}</UnderlineLink>
      </div>
    </div>
  )
}

function Banner({ slide }: { slide: BannerSlide }) {
  const art = (
    <picture>
      {slide.mobileImage && <source media="(max-width: 600px)" srcSet={slide.mobileImage} />}
      <img src={slide.desktopImage} alt={slide.alt} className={styles.bannerImage} />
    </picture>
  )

  return (
    <div className={styles.banner}>
      <img src={slide.desktopImage} alt="" aria-hidden="true" className={styles.bannerBackdrop} />
      {slide.href ? (
        <a href={slide.href} target="_blank" rel="noopener noreferrer" className={styles.bannerLink}>
          {art}
          <span className="visually-hidden"> (opens in a new tab)</span>
        </a>
      ) : (
        art
      )}
    </div>
  )
}
