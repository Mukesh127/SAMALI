// STIRA stock, consumption and replenishment. Sample data until the STIRA API is connected:
// generated from a fixed seed so every visit shows the same numbers.

export const CATEGORIES = [
  'Stationery Items',
  'Computer Accessories',
  'Housekeeping',
  'Refreshments',
  'Furniture',
  'Campaign / Event',
  'General Utility',
] as const
export type Category = (typeof CATEGORIES)[number]

export interface StockItem {
  id: number
  name: string
  category: Category
  unit: string
  /** Stock at or below this level needs reordering */
  reorderLevel: number
  /** Stock at or below this is critical: almost finished */
  safetyStock: number
  /** Units on purchase orders not yet received */
  onOrder: number
  /** Units in requests waiting for approval */
  pendingApproval: number
}

export interface ItemMonth {
  opening: number
  received: number
  consumed: number
  closing: number
  requests: number
}

export interface MonthTotals {
  key: string
  /** e.g. April */
  name: string
  short: string
  year: number
  hasData: boolean
  /** The month in progress */
  current: boolean
  opening: number
  received: number
  consumed: number
  closing: number
}

const CATALOGUE: [string, Category, string, number][] = [
  // name, category, unit, typical monthly use
  ['A4 copier paper', 'Stationery Items', 'ream', 140],
  ['Transparent folder (L-shape)', 'Stationery Items', 'pc', 120],
  ['Spiral slip pad for meeting', 'Stationery Items', 'pc', 80],
  ['Envelope SE-6 (printed)', 'Stationery Items', 'pc', 78],
  ['Ball pen (blue)', 'Stationery Items', 'pc', 110],
  ['Gel pen (black)', 'Stationery Items', 'pc', 60],
  ['Pen for meeting', 'Stationery Items', 'pc', 52],
  ['Binder clip (pkt.)', 'Stationery Items', 'pkt', 18],
  ['Stapler pins 24/6', 'Stationery Items', 'box', 30],
  ['Stapler (heavy duty)', 'Stationery Items', 'pc', 4],
  ['Box file', 'Stationery Items', 'pc', 36],
  ['Register (200 pages)', 'Stationery Items', 'pc', 22],
  ['Highlighter', 'Stationery Items', 'pc', 26],
  ['Eraser', 'Stationery Items', 'pc', 14],
  ['Glue stick', 'Stationery Items', 'pc', 20],
  ['Cello tape (transparent)', 'Stationery Items', 'roll', 24],
  ['Alphabet register', 'Stationery Items', 'pc', 6],
  ['My clear bag / conference folder', 'Stationery Items', 'pc', 72],
  ['Paper supporter', 'Stationery Items', 'pc', 3],
  ['Toner HP CE278A', 'Computer Accessories', 'pc', 6],
  ['Toner HP CF277A', 'Computer Accessories', 'pc', 5],
  ['Canon toner 055 (black)', 'Computer Accessories', 'pc', 4],
  ['Canon toner 055 (cyan)', 'Computer Accessories', 'pc', 3],
  ['Toshiba toner 6528-A', 'Computer Accessories', 'pc', 3],
  ['Toner HP CC388A', 'Computer Accessories', 'pc', 5],
  ['LaserJet HP 416A (all colours)', 'Computer Accessories', 'set', 1],
  ['USB pen drive 32 GB', 'Computer Accessories', 'pc', 8],
  ['Wireless mouse', 'Computer Accessories', 'pc', 7],
  ['Keyboard (USB)', 'Computer Accessories', 'pc', 4],
  ['Tissue paper (pkt)', 'Housekeeping', 'pkt', 75],
  ['Cleaning duster (cotton)', 'Housekeeping', 'pc', 55],
  ['Hand wash (500 ml)', 'Housekeeping', 'bottle', 30],
  ['Room freshener', 'Housekeeping', 'can', 16],
  ['Tea (1 kg)', 'Refreshments', 'pkt', 12],
  ['Coffee mug (1 pc)', 'Refreshments', 'pc', 6],
  ['Sugar cubes (pkt)', 'Refreshments', 'pkt', 14],
  ['Electric kettle', 'Refreshments', 'pc', 2],
  ['Office chair cushion', 'Furniture', 'pc', 3],
  ['Desk organiser', 'Furniture', 'pc', 5],
  ['Foot rest', 'Furniture', 'pc', 2],
  ['Banner stand', 'Campaign / Event', 'pc', 2],
  ['Name badge holder', 'Campaign / Event', 'pc', 40],
  ['Packing paper (brown)', 'General Utility', 'roll', 6],
  ['Extension board', 'General Utility', 'pc', 4],
  ['Batteries AA (pkt)', 'General Utility', 'pkt', 10],
]

// Small deterministic random generator, so sample numbers stay the same between visits
function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const MONTHS = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March']

export const FINANCIAL_YEARS = ['2026-27', '2025-26'] as const
export type FinancialYear = (typeof FINANCIAL_YEARS)[number]

/** The month the sample data runs up to: December 2026 */
const TODAY = { year: 2026, month: 11 }

export interface StiraYear {
  fy: FinancialYear
  items: StockItem[]
  /** Per item, one entry per FY month (12); months without data are zero */
  ledger: Map<number, ItemMonth[]>
  months: MonthTotals[]
}

function buildYear(fy: FinancialYear): StiraYear {
  const startYear = Number(fy.slice(0, 4))
  const rand = seeded(startYear * 7919)
  const months: MonthTotals[] = MONTHS.map((name, i) => {
    const year = i < 9 ? startYear : startYear + 1
    const monthIndex = (i + 3) % 12
    const past = year < TODAY.year || (year === TODAY.year && monthIndex <= TODAY.month)
    return {
      key: `${year}-${String(monthIndex + 1).padStart(2, '0')}`,
      name,
      short: name.slice(0, 3),
      year,
      hasData: past,
      current: year === TODAY.year && monthIndex === TODAY.month,
      opening: 0,
      received: 0,
      consumed: 0,
      closing: 0,
    }
  })

  const items: StockItem[] = []
  const ledger = new Map<number, ItemMonth[]>()

  CATALOGUE.forEach(([name, category, unit, use], idx) => {
    const id = idx + 1
    const reorderLevel = Math.max(2, Math.round(use * 0.9))
    const safetyStock = Math.max(1, Math.round(reorderLevel * 0.4))
    let stock = Math.round(use * (3 + rand() * 2))
    // Some items go without a delivery for their last few months, so the alerts have something to show
    const starve = idx % 6 === 3 ? 3 : idx % 6 === 1 ? 1 : 0
    const lastIndex = months.findLastIndex((m) => m.hasData)
    const rows: ItemMonth[] = []
    months.forEach((m, i) => {
      if (!m.hasData) {
        rows.push({ opening: 0, received: 0, consumed: 0, closing: 0, requests: 0 })
        return
      }
      // Busier in the last quarter of the calendar year (budget reviews, events)
      const season = 1 + 0.35 * Math.sin(((i - 3) / 12) * Math.PI * 2)
      const partial = m.current ? 0.6 : 1
      const want = Math.round(use * season * (0.7 + rand() * 0.6) * partial)
      // The store restocks whenever an item gets close to its reorder level
      const due = stock < reorderLevel * 2.5
      const received = due && i <= lastIndex - starve ? Math.round(use * (starve === 3 ? 2 : 3 + rand() * 1.5)) : 0
      const opening = stock
      const available = opening + received
      const consumed = Math.min(available, want)
      stock = available - consumed
      rows.push({ opening, received, consumed, closing: stock, requests: Math.max(0, Math.round(consumed / Math.max(1, use / 12))) })
    })
    // A few items are deliberately run down so the alerts and replenishment have something to show
    items.push({
      id,
      name,
      category,
      unit,
      reorderLevel,
      safetyStock,
      onOrder: idx % 7 === 2 ? Math.round(use * 0.8) : 0,
      pendingApproval: idx % 4 === 1 ? Math.max(1, Math.round(use * 0.15 * rand())) : 0,
    })
    ledger.set(id, rows)
  })

  months.forEach((m, i) => {
    if (!m.hasData) return
    for (const rows of ledger.values()) {
      m.opening += rows[i].opening
      m.received += rows[i].received
      m.consumed += rows[i].consumed
      m.closing += rows[i].closing
    }
  })

  return { fy, items, ledger, months }
}

const cache = new Map<FinancialYear, StiraYear>()
export function stiraYear(fy: FinancialYear): StiraYear {
  let year = cache.get(fy)
  if (!year) {
    year = buildYear(fy)
    cache.set(fy, year)
  }
  return year
}

/* ---------- Derived figures ---------- */

export type ForecastBasis = '3m' | '1y'

export interface ItemSummary {
  item: StockItem
  issued: number
  requests: number
  inHand: number
  /** Last three complete months, newest first: C1, C2, C3 */
  recent: [number, number, number]
  /** Forecast use per month */
  monthlyForecast: number
  /** Forecast use over the basis period (3 months or 12 months) */
  demand: number
  /** Units to order: demand + safety stock − available − on order */
  reorder: number
  low: boolean
  critical: boolean
}

export function summarise(year: StiraYear, basis: ForecastBasis): ItemSummary[] {
  const done = year.months.map((m, i) => (m.hasData && !m.current ? i : -1)).filter((i) => i >= 0)
  const last3 = done.slice(-3).reverse()
  const lastWithData = year.months.map((m, i) => (m.hasData ? i : -1)).filter((i) => i >= 0).at(-1) ?? 0
  return year.items.map((item) => {
    const rows = year.ledger.get(item.id)!
    const issued = rows.reduce((s, r) => s + r.consumed, 0)
    const requests = rows.reduce((s, r) => s + r.requests, 0)
    const inHand = rows[lastWithData].closing
    const recent = [0, 1, 2].map((k) => (last3[k] !== undefined ? rows[last3[k]].consumed : 0)) as [number, number, number]
    // Weighted moving average: 0.5 × C1 + 0.3 × C2 + 0.2 × C3
    const weighted = 0.5 * recent[0] + 0.3 * recent[1] + 0.2 * recent[2]
    const average = done.length ? done.reduce((s, i) => s + rows[i].consumed, 0) / done.length : 0
    const monthlyForecast = Math.round(basis === '3m' ? weighted : average)
    const demand = monthlyForecast * (basis === '3m' ? 3 : 12)
    const reorder = Math.max(0, demand + item.safetyStock - inHand - item.onOrder)
    return {
      item,
      issued,
      requests,
      inHand,
      recent,
      monthlyForecast,
      demand,
      reorder,
      low: inHand <= item.reorderLevel,
      critical: inHand <= item.safetyStock,
    }
  })
}

export interface CategoryLine {
  category: Category
  items: number
  units: number
}

export function byCategory(rows: ItemSummary[], units: (r: ItemSummary) => number): CategoryLine[] {
  const map = new Map<Category, CategoryLine>()
  for (const r of rows) {
    const line = map.get(r.item.category) ?? { category: r.item.category, items: 0, units: 0 }
    line.items += 1
    line.units += units(r)
    map.set(r.item.category, line)
  }
  return [...map.values()].sort((a, b) => b.items - a.items || b.units - a.units)
}
