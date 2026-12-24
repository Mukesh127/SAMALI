import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import BarChart from '../../components/portal/BarChart'
import Card from '../../components/portal/Card'
import DataTable, { type Column } from '../../components/portal/DataTable'
import EmptyState from '../../components/portal/EmptyState'
import PageHeader from '../../components/portal/PageHeader'
import SectionHead from '../../components/portal/SectionHead'
import Segmented from '../../components/portal/Segmented'
import StatusBadge from '../../components/portal/StatusBadge'
import { usePortal } from '../../components/layout/PortalLayout'
import { usePageTitle } from '../../hooks/usePageTitle'
import { STIRA_LINKS, pendingItemApprovals, pendingReturnApprovals, requestStore, returnStore } from '../../data/stira'
import {
  FINANCIAL_YEARS,
  byCategory,
  stiraYear,
  summarise,
  type CategoryLine,
  type FinancialYear,
  type ForecastBasis,
  type ItemSummary,
  type MonthTotals,
} from '../../data/stiraInventory'
import styles from './Stira.module.css'

const n = (v: number) => v.toLocaleString('en-IN')
const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0)
const PREVIEW_MONTHS = 4
const PREVIEW_ROWS = 6

type View = 'cards' | 'chart'
type ItemView = 'table' | 'chart'

export default function StiraAdminDashboard() {
  const { user } = usePortal()
  const title = user.isSuperAdmin ? 'STIRA reviewer dashboard' : 'STIRA admin dashboard'
  usePageTitle(title)
  const [fy, setFy] = useState<FinancialYear>(FINANCIAL_YEARS[0])
  const [basis, setBasis] = useState<ForecastBasis>('3m')
  const year = stiraYear(fy)
  const rows = useMemo(() => summarise(year, basis), [year, basis])
  const current = fy === FINANCIAL_YEARS[0]

  return (
    <div className={styles.page}>
      <PageHeader
        title={title}
        description="Stationery stock, consumption and demand across the Ministry."
        aside={
          <div className={styles.controls}>
            <div className={styles.control}>
              <span className={styles.controlLabel} id="basis-label">Forecast basis</span>
              <Segmented<ForecastBasis>
                label="Forecast and replenishment basis"
                value={basis}
                onChange={setBasis}
                options={[
                  { value: '3m', label: '3 months' },
                  { value: '1y', label: '1 year' },
                ]}
              />
            </div>
            <label className={styles.control}>
              <span className={styles.controlLabel}>Financial year</span>
              <select className={styles.select} value={fy} onChange={(e) => setFy(e.target.value as FinancialYear)}>
                {FINANCIAL_YEARS.map((y) => <option key={y} value={y}>FY {y}</option>)}
              </select>
            </label>
          </div>
        }
      />

      <Overview rows={rows} months={year.months} current={current} />
      <MonthlyConsumption months={year.months} fy={fy} />

      <div className={styles.split}>
        <ItemConsumption rows={rows} />
        <LowStock rows={rows} />
      </div>

      <div className={styles.split}>
        <Forecast rows={rows} basis={basis} />
        <UsageRanking rows={rows} />
      </div>

      <Replenishment rows={rows} basis={basis} />
    </div>
  )
}

/* ---------- Headline figures ---------- */

function Overview({ rows, months, current }: { rows: ItemSummary[]; months: MonthTotals[]; current: boolean }) {
  const requestLines = rows.reduce((s, r) => s + r.requests, 0)
  const total = Math.round(requestLines / 2.4)
  const pending = current ? pendingItemApprovals(requestStore.use()).length : 0
  const pendingReturns = pendingReturnApprovals(returnStore.use()).length
  const rejected = Math.round(total * 0.03)
  const returns = Math.round(total * 0.035) + (current ? pendingReturns : 0)
  const stock = rows.reduce((s, r) => s + r.inHand, 0)
  const pendingUnits = rows.reduce((s, r) => s + r.item.pendingApproval, 0)
  const received = months.reduce((s, m) => s + m.received, 0)

  const stats = [
    { value: n(total), label: 'Total requests', hint: 'Requisitions received this year' },
    { value: n(pending), label: 'Pending requests', hint: 'Waiting for approval or issue', href: STIRA_LINKS.itemApprovals, warn: pending > 0 },
    { value: n(total - pending - rejected), label: 'Approved requests', hint: 'Approved and processed' },
    { value: n(returns), label: 'Return records', hint: 'Items returned to the store', href: STIRA_LINKS.returnApprovals },
    { value: n(stock), label: 'Total stock', hint: `Units in the store · ${n(received)} received this year`, href: '/apps/stira/stock' },
    { value: n(pendingUnits), label: 'Units pending approval', hint: 'In requests not yet approved' },
  ]

  return (
    <section aria-label="At a glance">
      <ul className={styles.stats}>
        {stats.map((s) => {
          const body = (
            <>
              <span className={styles.statValue}>{s.value}</span>
              <span className={styles.statLabel}>{s.label}</span>
              <span className={styles.statHint}>{s.hint}</span>
            </>
          )
          const cls = `${styles.stat} ${s.warn ? styles.warn : ''}`
          return <li key={s.label}>{s.href ? <Link to={s.href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>}</li>
        })}
      </ul>
    </section>
  )
}

/* ---------- Monthly consumption ---------- */

function MonthlyConsumption({ months, fy }: { months: MonthTotals[]; fy: FinancialYear }) {
  const [view, setView] = useState<View>('cards')
  const [all, setAll] = useState(false)
  const withData = months.filter((m) => m.hasData)
  const complete = withData.filter((m) => !m.current)
  const avgUse = complete.length ? Math.round(complete.reduce((s, m) => s + m.consumed, 0) / complete.length) : 0
  const avgLevel = complete.length ? Math.round(complete.reduce((s, m) => s + pct(m.consumed, m.opening + m.received), 0) / complete.length) : 0
  const peak = complete.reduce<MonthTotals | null>((best, m) => (!best || m.consumed > best.consumed ? m : best), null)
  // Latest months first in the preview, so the month in progress is always visible
  const latest = withData.slice(-PREVIEW_MONTHS)
  const shown = all ? months : latest

  return (
    <section aria-labelledby="monthly-heading">
      <SectionHead
        id="monthly-heading"
        title="Monthly consumption"
        action={
          <Segmented<View>
            label="Show monthly consumption as"
            value={view}
            onChange={setView}
            options={[
              { value: 'cards', label: 'Months' },
              { value: 'chart', label: 'Chart' },
            ]}
          />
        }
      />
      <div className={styles.monthSummary}>
        <div>
          <p className={styles.summaryLabel}>Average monthly consumption</p>
          <p className={styles.summaryValue}>
            {avgLevel}%
            <span>{n(avgUse)} units a month · FY {fy}</span>
          </p>
        </div>
        {peak && (
          <div className={styles.peak}>
            <p className={styles.summaryLabel}>Highest use</p>
            <p className={styles.peakValue}>{peak.name} {peak.year} · {n(peak.consumed)} units</p>
          </div>
        )}
      </div>

      {view === 'cards' ? (
        <>
          <ol className={styles.months}>
            {shown.map((m) => {
              const level = pct(m.consumed, m.opening + m.received)
              return (
                <li key={m.key} className={styles.month} data-empty={!m.hasData || undefined}>
                  <div className={styles.monthHead}>
                    <span className={styles.monthName}>{m.name} <span>{m.year}</span></span>
                    {m.current ? <StatusBadge tone="warning">In progress</StatusBadge> : !m.hasData && <StatusBadge>No data</StatusBadge>}
                  </div>
                  <dl className={styles.monthFigures}>
                    <div><dt>Opening</dt><dd>{m.hasData ? n(m.opening) : '—'}</dd></div>
                    <div><dt>Consumed</dt><dd>{m.hasData ? n(m.consumed) : '—'}</dd></div>
                    <div><dt>Closing</dt><dd>{m.hasData ? n(m.closing) : '—'}</dd></div>
                  </dl>
                  <div className={styles.level}>
                    <span>Consumption level</span>
                    <strong>{m.hasData ? `${level}%` : '—'}</strong>
                  </div>
                  <span className={styles.meter} aria-hidden="true"><span style={{ width: `${level}%` }} /></span>
                  {m.hasData && m.received > 0 && <p className={styles.received}>+{n(m.received)} received</p>}
                </li>
              )
            })}
          </ol>
          <button type="button" className={styles.more} onClick={() => setAll((v) => !v)} aria-expanded={all}>
            {all ? `Show the latest ${PREVIEW_MONTHS} months` : 'Show all 12 months'}
          </button>
        </>
      ) : (
        <div className={styles.panel}>
          <BarChart
            title={`Units consumed each month, FY ${fy}`}
            series={[{ name: 'Consumed', slot: 1 }]}
            groups={months.map((m) => ({
              label: m.short,
              note: m.current ? 'So far' : undefined,
              values: [m.hasData ? m.consumed : null],
            }))}
            labelled={peak ? [months.indexOf(peak)] : []}
          />
          <p className={styles.chartNote}>Months after December have no data yet. Switch to Months for opening and closing stock.</p>
        </div>
      )}
    </section>
  )
}

/* ---------- Item-wise consumption ---------- */

function ItemConsumption({ rows }: { rows: ItemSummary[] }) {
  const [view, setView] = useState<ItemView>('table')
  const columns: Column<ItemSummary>[] = [
    { key: 'item', label: 'Item', render: (r) => <span className={styles.itemCell}><strong>{r.item.name}</strong><span>{r.item.category}</span></span>, sortValue: (r) => r.item.name },
    { key: 'issued', label: 'Issued', render: (r) => n(r.issued), sortValue: (r) => r.issued, align: 'num' },
    { key: 'pending', label: 'Pending', render: (r) => (r.item.pendingApproval ? n(r.item.pendingApproval) : '—'), sortValue: (r) => r.item.pendingApproval, align: 'num' },
    { key: 'hand', label: 'In hand', render: (r) => <span className={r.low ? styles.lowText : undefined}>{n(r.inHand)}</span>, sortValue: (r) => r.inHand, align: 'num' },
  ]
  const top = [...rows].sort((a, b) => b.issued - a.issued).slice(0, 10)

  return (
    <Card
      title="Item-wise consumption"
      aside={
        <Segmented<ItemView>
          label="Show item-wise consumption as"
          value={view}
          onChange={setView}
          options={[
            { value: 'table', label: 'Table' },
            { value: 'chart', label: 'Chart' },
          ]}
        />
      }
    >
      {view === 'table' ? (
        <DataTable
          caption="Units issued, pending approval and in hand, per item"
          columns={columns}
          rows={rows}
          rowKey={(r) => r.item.id}
          searchText={(r) => `${r.item.name} ${r.item.category}`}
          searchLabel="Search items or categories"
          initialSort={{ key: 'issued', dir: 'desc' }}
          pageSizes={[8, 20, 50]}
        />
      ) : (
        <BarChart
          title="Ten most issued items this year"
          series={[{ name: 'Issued', slot: 1 }]}
          groups={top.map((r) => ({ label: r.item.name, values: [r.issued] }))}
          labelled={[0]}
          height={260}
        />
      )}
    </Card>
  )
}

/* ---------- Low stock ---------- */

function LowStock({ rows }: { rows: ItemSummary[] }) {
  const low = rows
    .filter((r) => r.low)
    .sort((a, b) => a.inHand / a.item.reorderLevel - b.inHand / b.item.reorderLevel)
  const [all, setAll] = useState(false)
  const shown = all ? low : low.slice(0, PREVIEW_ROWS)

  return (
    <Card title="Low stock alerts" aside={<span className={styles.count} data-tone={low.length ? 'danger' : undefined}>{low.length}</span>}>
      {low.length === 0 ? (
        <EmptyState title="All stock is above its reorder level" />
      ) : (
        <>
          <ul className={styles.alerts}>
            {shown.map((r) => (
              <li key={r.item.id} className={styles.alert}>
                <div className={styles.alertHead}>
                  <strong>{r.item.name}</strong>
                  <StatusBadge tone={r.critical ? 'danger' : 'warning'}>{r.critical ? 'Critical' : 'Low'}</StatusBadge>
                </div>
                <p className={styles.alertMeta}>
                  {n(r.inHand)} {r.item.unit} left · reorder at {n(r.item.reorderLevel)} · short by {n(Math.max(0, r.item.reorderLevel - r.inHand))}
                </p>
                <span className={styles.meter} data-tone={r.critical ? 'danger' : 'warning'} aria-hidden="true">
                  <span style={{ width: `${Math.min(100, pct(r.inHand, r.item.reorderLevel))}%` }} />
                </span>
              </li>
            ))}
          </ul>
          {low.length > PREVIEW_ROWS && (
            <button type="button" className={styles.more} onClick={() => setAll((v) => !v)} aria-expanded={all}>
              {all ? 'Show fewer' : `Show all ${low.length}`}
            </button>
          )}
        </>
      )}
    </Card>
  )
}

/* ---------- Demand forecasting ---------- */

function Forecast({ rows, basis }: { rows: ItemSummary[]; basis: ForecastBasis }) {
  const [all, setAll] = useState(false)
  // Items whose forecast is furthest above their latest month, i.e. demand is rising
  const rising = rows
    .filter((r) => r.monthlyForecast > 0)
    .map((r) => ({ r, change: r.recent[0] ? r.monthlyForecast / r.recent[0] : 2 }))
    .sort((a, b) => b.change - a.change || b.r.monthlyForecast - a.r.monthlyForecast)
  const shown = all ? rising : rising.slice(0, 6)
  const period = basis === '3m' ? 'next 3 months' : 'next 12 months'

  return (
    <Card title="Demand forecasting">
      <p className={styles.formula}>
        {basis === '3m' ? (
          <>Forecast = 0.5 × last month + 0.3 × the month before + 0.2 × the month before that. Shown for the {period}.</>
        ) : (
          <>Forecast = average monthly use over the financial year. Shown for the {period}.</>
        )}
      </p>
      <ul className={styles.forecasts}>
        {shown.map(({ r, change }) => {
          const tone = change >= 1.2 ? 'high' : change <= 0.8 ? 'low' : 'steady'
          return (
            <li key={r.item.id} className={styles.forecast}>
              <p className={styles.forecastName} title={r.item.name}>{r.item.name}</p>
              <dl className={styles.forecastFigures}>
                <div><dt>Last month</dt><dd>{n(r.recent[0])}</dd></div>
                <div className={styles.predicted}><dt>Forecast</dt><dd>{n(r.demand)}</dd></div>
              </dl>
              <span className={styles.trend} data-tone={tone}>
                {tone === 'high' ? 'Rising demand' : tone === 'low' ? 'Falling demand' : 'Steady demand'}
              </span>
            </li>
          )
        })}
      </ul>
      {rising.length > 6 && (
        <button type="button" className={styles.more} onClick={() => setAll((v) => !v)} aria-expanded={all}>
          {all ? 'Show fewer' : `Show all ${rising.length}`}
        </button>
      )}
    </Card>
  )
}

/* ---------- Frequently and rarely used ---------- */

function UsageRanking({ rows }: { rows: ItemSummary[] }) {
  const sorted = [...rows].sort((a, b) => b.requests - a.requests)
  const frequent = sorted.slice(0, 5)
  const rare = sorted.slice(-5).reverse()
  return (
    <Card title="How often items are requested">
      <div>
        <p className={styles.rankingTitle}>Most requested</p>
        <RankingList items={frequent} />
      </div>
      <div>
        <p className={styles.rankingTitle}>Least requested</p>
        <RankingList items={rare} />
      </div>
    </Card>
  )
}

function RankingList({ items }: { items: ItemSummary[] }) {
  return (
    <ol className={styles.ranking}>
      {items.map((r, i) => (
        <li key={r.item.id}>
          <span className={styles.rank}>{i + 1}</span>
          <span className={styles.itemCell}>
            <strong>{r.item.name}</strong>
            <span>{r.item.category}</span>
          </span>
          <span className={styles.times}>{n(r.requests)}×</span>
        </li>
      ))}
    </ol>
  )
}

/* ---------- Predictive replenishment ---------- */

function Replenishment({ rows, basis }: { rows: ItemSummary[]; basis: ForecastBasis }) {
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const toOrder = rows.filter((r) => r.reorder > 0).sort((a, b) => b.reorder - a.reorder)
  const critical = rows.filter((r) => r.critical)
  const orderUnits = toOrder.reduce((s, r) => s + r.reorder, 0)
  const shortage = critical.reduce((s, r) => s + Math.max(0, r.item.reorderLevel - r.inHand), 0)
  const top = toOrder.slice(0, 12)

  return (
    <section aria-labelledby="replenish-heading">
      <SectionHead id="replenish-heading" title="Predictive stock replenishment" />
      <p className={styles.formula}>
        Order = forecast for the {basis === '3m' ? 'next 3 months' : 'next 12 months'} + safety stock − in hand − on order.
      </p>

      <div className={styles.split}>
        <Card title="Suggested reorder" aside={<span className={styles.count}>{byCategory(toOrder, (r) => r.reorder).length} categories</span>}>
          <p className={styles.bigFigure}>
            <strong>{n(toOrder.length)}</strong> items to reorder <span>· {n(orderUnits)} units in all</span>
          </p>
          <CategoryTable lines={byCategory(toOrder, (r) => r.reorder)} itemLabel="Items" unitLabel="Reorder units" empty="No items need reordering" />
        </Card>
        <Card title="Critical items" aside={<span className={styles.count} data-tone={critical.length ? 'danger' : undefined}>{byCategory(critical, () => 0).length} categories</span>}>
          <p className={styles.bigFigure} data-tone="danger">
            <strong>{n(critical.length)}</strong> almost finished <span>· {n(shortage)} units short</span>
          </p>
          <CategoryTable lines={byCategory(critical, (r) => Math.max(0, r.item.reorderLevel - r.inHand))} itemLabel="Critical items" unitLabel="Shortage units" empty="No critical items" />
        </Card>
      </div>

      <Card
        title="In hand and suggested reorder, by item"
        className={styles.wide}
        aside={
          <Segmented<'chart' | 'table'>
            label="Show replenishment as"
            value={view}
            onChange={setView}
            options={[
              { value: 'chart', label: 'Chart' },
              { value: 'table', label: 'Table' },
            ]}
          />
        }
      >
        {top.length === 0 ? (
          <EmptyState title="Nothing to reorder" />
        ) : view === 'chart' ? (
          <BarChart
            title="Units in hand and suggested reorder for the items needing the most stock"
            series={[{ name: 'In hand', slot: 1 }, { name: 'Suggested reorder', slot: 2 }]}
            groups={top.map((r) => ({
              label: r.item.name,
              note: `Short by ${n(Math.max(0, r.item.reorderLevel - r.inHand))}`,
              values: [r.inHand, r.reorder],
              tag: r.critical ? 'Critical' : undefined,
            }))}
            labelled={[0]}
            height={280}
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <caption className="visually-hidden">Units in hand and suggested reorder</caption>
              <thead>
                <tr><th>Item</th><th className={styles.num}>In hand</th><th className={styles.num}>On order</th><th className={styles.num}>Forecast</th><th className={styles.num}>Suggested reorder</th></tr>
              </thead>
              <tbody>
                {top.map((r) => (
                  <tr key={r.item.id}>
                    <td>
                      <span className={styles.itemCell}><strong>{r.item.name}</strong><span>{r.item.category}{r.critical ? ' · Critical' : ''}</span></span>
                    </td>
                    <td className={styles.num}>{n(r.inHand)}</td>
                    <td className={styles.num}>{r.item.onOrder ? n(r.item.onOrder) : '—'}</td>
                    <td className={styles.num}>{n(r.demand)}</td>
                    <td className={styles.num}><strong>{n(r.reorder)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className={styles.chartNote}>
          Suggestions are based on past consumption, current stock and pending orders. Review them before raising a purchase order.
        </p>
      </Card>
    </section>
  )
}

function CategoryTable({ lines, itemLabel, unitLabel, empty }: { lines: CategoryLine[]; itemLabel: string; unitLabel: string; empty: string }) {
  if (lines.length === 0) return <EmptyState title={empty} />
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr><th>Category</th><th className={styles.num}>{itemLabel}</th><th className={styles.num}>{unitLabel}</th></tr>
        </thead>
        <tbody>
          {lines.map((l) => (
            <tr key={l.category}>
              <td>{l.category}</td>
              <td className={styles.num}>{n(l.items)}</td>
              <td className={styles.num}>{n(l.units)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
