import Icon from '../../components/ui/Icon'
import styles from './Screens.module.css'

// A number with − and + buttons, kept between min and max
export default function Stepper({ value, min = 1, max, label, onChange }: { value: number; min?: number; max: number; label: string; onChange: (v: number) => void }) {
  const clamp = (v: number) => Math.max(min, Math.min(max, Number.isFinite(v) ? Math.round(v) : min))
  return (
    <span className={styles.stepper}>
      <button type="button" onClick={() => onChange(clamp(value - 1))} disabled={value <= min} aria-label="Fewer">
        <Icon name="minus" size={14} />
      </button>
      <input type="number" value={value} min={min} max={max} aria-label={label} onChange={(e) => onChange(clamp(Number(e.target.value)))} />
      <button type="button" onClick={() => onChange(clamp(value + 1))} disabled={value >= max} aria-label="More">
        <Icon name="plus" size={14} />
      </button>
    </span>
  )
}
