import { useId } from 'react'
import styles from './BarChart.module.css'

export interface BarSeries {
  name: string
  /** 1 or 2: the validated chart colour slot */
  slot: 1 | 2
}

export interface BarGroup {
  label: string
  /** Second line under the label, e.g. a shortage */
  note?: string
  /** One value per series; null means no data (e.g. a future month) */
  values: (number | null)[]
  /** Small tag above the group, e.g. Critical */
  tag?: string
}

interface BarChartProps {
  title: string
  series: BarSeries[]
  groups: BarGroup[]
  /** Formats values in labels and tooltips */
  format?: (v: number) => string
  /** Index of groups whose largest value is labelled on the chart */
  labelled?: number[]
  height?: number
}

const nice = (max: number) => {
  if (max <= 0) return 10
  const pow = 10 ** Math.floor(Math.log10(max))
  const step = [1, 2, 2.5, 5, 10].find((s) => (s * pow * 4) >= max) ?? 10
  return step * pow * 4
}

const defaultFormat = (v: number) => v.toLocaleString('en-IN')

// Vertical bars on one axis, with a hover/focus tooltip per group. Pair it with a table view.
export default function BarChart({ title, series, groups, format = defaultFormat, labelled = [], height = 240 }: BarChartProps) {
  const id = useId()
  const max = nice(Math.max(0, ...groups.flatMap((g) => g.values.map((v) => v ?? 0))))
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(max * t))

  return (
    <figure className={styles.figure} aria-labelledby={`${id}-title`}>
      <figcaption className={styles.caption}>
        <span id={`${id}-title`} className="visually-hidden">{title}</span>
        {series.length > 1 && (
          <ul className={styles.legend}>
            {series.map((s) => (
              <li key={s.name}>
                <span className={styles.swatch} data-slot={s.slot} aria-hidden="true" />
                {s.name}
              </li>
            ))}
          </ul>
        )}
      </figcaption>

      <div className={styles.frame}>
        <div className={styles.axis} style={{ height }} aria-hidden="true">
          {ticks.slice().reverse().map((t) => <span key={t}>{format(t)}</span>)}
        </div>
        <div className={styles.scroll}>
          <ol className={styles.plot} style={{ height, '--groups': groups.length } as React.CSSProperties}>
            {ticks.map((t) => (
              <li key={`grid-${t}`} className={styles.grid} style={{ bottom: `${(t / max) * 100}%` }} aria-hidden="true" />
            ))}
            {groups.map((g, gi) => {
              const top = Math.max(...g.values.map((v) => v ?? 0))
              const summary = g.values.every((v) => v === null)
                ? `${g.label}: no data`
                : `${g.label}: ${series.map((s, i) => `${s.name} ${g.values[i] === null ? 'no data' : format(g.values[i]!)}`).join(', ')}`
              return (
                <li key={g.label} className={styles.group} tabIndex={0} aria-label={summary} data-edge={gi === 0 ? 'start' : gi === groups.length - 1 ? 'end' : undefined}>
                  {g.tag && <span className={styles.tag}>{g.tag}</span>}
                  <span className={styles.bars}>
                    {g.values.map((v, i) => (
                      <span
                        key={series[i].name}
                        className={styles.bar}
                        data-slot={series[i].slot}
                        data-empty={v === null || v === 0 ? '' : undefined}
                        style={{ height: `${((v ?? 0) / max) * 100}%` }}
                      >
                        {labelled.includes(gi) && v === top && v !== null && <span className={styles.value}>{format(v)}</span>}
                      </span>
                    ))}
                  </span>
                  <span className={styles.tooltip} role="presentation">
                    <strong>{g.label}</strong>
                    {series.map((s, i) => (
                      <span key={s.name} className={styles.tipRow}>
                        <span className={styles.swatch} data-slot={s.slot} aria-hidden="true" />
                        {s.name}
                        <b>{g.values[i] === null ? 'No data' : format(g.values[i]!)}</b>
                      </span>
                    ))}
                    {g.note && <span className={styles.tipNote}>{g.note}</span>}
                  </span>
                </li>
              )
            })}
          </ol>
          <ol className={styles.labels} style={{ '--groups': groups.length } as React.CSSProperties} aria-hidden="true">
            {groups.map((g) => (
              <li key={g.label}>
                <span>{g.label}</span>
                {g.note && <span className={styles.note}>{g.note}</span>}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </figure>
  )
}
