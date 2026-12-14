import { useRef, useState, type CSSProperties, type KeyboardEvent, type TouchEvent } from 'react'
import PillButton from '../../../components/ui/PillButton'
import { heroSlides, type BannerSlide, type ContentSlide } from '../../../data/home'
import pauseIcon from '../../../assets/icons/pause.svg'
import playIcon from '../../../assets/icons/play.svg'
import styles from './Hero.module.css'

const SLIDE_MS = 7000
const SWIPE_PX = 50

export default function Hero() {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const touchX = useRef<number | null>(null)
  const total = heroSlides.length
  const slide = heroSlides[index]

  const goTo = (i: number) => setIndex((i + total) % total)
  const next = () => goTo(index + 1)

  const onActionsKey = (e: KeyboardEvent) => {
    const delta = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!delta) return
    e.preventDefault()
    goTo(index + delta)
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
      className={`force-dark ${styles.hero} ${slide.kind === 'banner' ? styles.onBanner : ''}`}
      aria-roledescription="carousel"
      aria-label="SAMALI highlights"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* Page heading; slides carry statements or artwork, not headings */}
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
          role="group"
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

        <div className={styles.actions} onKeyDown={onActionsKey}>
          {slide.kind === 'content' && (
            <PillButton to={slide.cta.to} size="lg" icon="arrowRight">
              {slide.cta.label}
            </PillButton>
          )}

          <button
            type="button"
            className={styles.toggle}
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}
          >
            {/* Ring stroke counts down to the next slide; keyed per slide so it restarts */}
            <svg className={styles.ring} viewBox="0 0 52 52" aria-hidden="true">
              <circle className={styles.ringTrack} cx="26" cy="26" r="25" pathLength={100} />
              <circle
                key={slide.id}
                className={`${styles.ringProgress} ${paused ? styles.ringPaused : ''}`}
                cx="26"
                cy="26"
                r="25"
                pathLength={100}
                style={{ '--slide-ms': `${SLIDE_MS}ms` } as CSSProperties}
                onAnimationEnd={next}
              />
            </svg>
            <img src={paused ? playIcon : pauseIcon} alt="" width={14} height={14} />
          </button>
        </div>
      </div>
    </section>
  )
}

function SlideCopy({ slide }: { slide: ContentSlide }) {
  return (
    <div className={styles.copyInner}>
      <p className={styles.statement}>
        <strong>{slide.lead}</strong> {slide.body} — <strong>{slide.emphasis}</strong>
      </p>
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
