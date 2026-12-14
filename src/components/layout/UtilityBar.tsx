import { useAccessibility } from '../../context/AccessibilityContext'
import styles from './UtilityBar.module.css'

const FONT_CONTROLS = [
  { step: 0, label: 'A−', name: 'Decrease font size' },
  { step: 1, label: 'A', name: 'Default font size' },
  { step: 2, label: 'A+', name: 'Increase font size' },
] as const

export default function UtilityBar() {
  const { fontStep, setFontStep, highContrast, toggleContrast, theme, toggleTheme } = useAccessibility()

  return (
    <div className={styles.bar}>
      <div className={`container ${styles.inner}`}>
        <p className={styles.gov}>
          <span lang="hi">भारत सरकार</span>
          <span aria-hidden="true">·</span>
          <span>Government of India</span>
        </p>

        <ul className={styles.tools}>
          <li className={styles.hideSm}>
            <a href="#main-content" className={styles.tool}>Skip to main content</a>
          </li>
          {/* Screen reader access page — route to be added with inner pages */}
          <li className={styles.hideSm}>
            <a href="/screen-reader-access" className={styles.tool}>Screen reader</a>
          </li>
          <li>
            <div className={styles.fontControls} role="group" aria-label="Font size">
              {FONT_CONTROLS.map(({ step, label, name }) => (
                <button
                  key={step}
                  type="button"
                  className={styles.tool}
                  aria-label={name}
                  aria-pressed={fontStep === step}
                  onClick={() => setFontStep(step)}
                >
                  {label}
                </button>
              ))}
            </div>
          </li>
          <li>
            <button type="button" className={styles.tool} aria-pressed={highContrast} onClick={toggleContrast}>
              Contrast
            </button>
          </li>
          <li>
            <button
              type="button"
              className={styles.tool}
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </li>
          <li>
            {/* Hindi version — wire to i18n once translations are available */}
            <a href="/hi" lang="hi" hrefLang="hi" className={styles.lang}>हिन्दी</a>
          </li>
        </ul>
      </div>
    </div>
  )
}
