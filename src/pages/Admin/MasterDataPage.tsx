import { useState, type FormEvent } from 'react'
import DataTable, { type Column } from '../../components/portal/DataTable'
import Dialog from '../../components/portal/Dialog'
import PageHeader from '../../components/portal/PageHeader'
import Segmented from '../../components/portal/Segmented'
import StatusBadge from '../../components/portal/StatusBadge'
import PillButton from '../../components/ui/PillButton'
import TextField from '../../components/ui/TextField'
import Icon from '../../components/ui/Icon'
import { usePageTitle } from '../../hooks/usePageTitle'
import { designationStore, divisionStore, nextId, officeStore } from '../../data/masters'
import type { Store } from '../../data/store'
import { userStore } from '../../data/users'
import styles from './Admin.module.css'

type Row = { id: number; active: boolean } & Record<string, string | number | boolean>

interface FieldSpec {
  key: string
  label: string
  type?: 'number'
  /** Checked for duplicates, ignoring case */
  unique?: boolean
  min?: number
  max?: number
}

interface MasterConfig {
  title: string
  singular: string
  description: string
  store: Store<Row[]>
  fields: FieldSpec[]
  /** The user field that points at this list, to count who uses each entry */
  userKey: 'designationId' | 'officeId' | 'divisionId'
}

const CONFIG: Record<'designations' | 'offices' | 'divisions', MasterConfig> = {
  designations: {
    title: 'Designations',
    singular: 'designation',
    description: 'Designations people choose when they register. The pay level decides which applications they get.',
    store: designationStore as unknown as Store<Row[]>,
    userKey: 'designationId',
    fields: [
      { key: 'short', label: 'Name (short)', unique: true },
      { key: 'fullName', label: 'Full name' },
      { key: 'payLevel', label: 'Pay level', type: 'number', min: 0, max: 18 },
    ],
  },
  offices: {
    title: 'Office locations',
    singular: 'office location',
    description: 'Buildings people can choose as their office.',
    store: officeStore as unknown as Store<Row[]>,
    userKey: 'officeId',
    fields: [
      { key: 'name', label: 'Office location', unique: true },
      { key: 'district', label: 'District' },
      { key: 'state', label: 'State / UT' },
    ],
  },
  divisions: {
    title: 'Divisions',
    singular: 'division',
    description: 'Divisions people can belong to.',
    store: divisionStore as unknown as Store<Row[]>,
    userKey: 'divisionId',
    fields: [
      { key: 'short', label: 'Name', unique: true },
      { key: 'displayName', label: 'Display name' },
      { key: 'code', label: 'Code', unique: true },
    ],
  },
}

type Filter = 'all' | 'active' | 'inactive'

function EditDialog({ config, row, rows, onClose, onSaved }: {
  config: MasterConfig
  row: Row | null
  rows: Row[]
  onClose: () => void
  onSaved: (message: string) => void
}) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(config.fields.map((f) => [f.key, row ? String(row[f.key] ?? '') : ''])),
  )
  const [active, setActive] = useState(row?.active ?? true)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const found: Record<string, string> = {}
    for (const f of config.fields) {
      const v = values[f.key].trim()
      if (!v) found[f.key] = `Enter the ${f.label.toLowerCase()}`
      else if (f.type === 'number' && (!Number.isInteger(Number(v)) || Number(v) < (f.min ?? 0) || Number(v) > (f.max ?? 99))) {
        found[f.key] = `Enter a whole number from ${f.min} to ${f.max}`
      } else if (f.unique && rows.some((r) => r.id !== row?.id && String(r[f.key]).toLowerCase() === v.toLowerCase())) {
        found[f.key] = `Another ${config.singular} already uses this`
      }
    }
    setErrors(found)
    if (Object.keys(found).length) return
    const data = Object.fromEntries(config.fields.map((f) => [f.key, f.type === 'number' ? Number(values[f.key]) : values[f.key].trim()]))
    if (row) {
      config.store.set((list) => list.map((r) => (r.id === row.id ? { ...r, ...data, active } : r)))
      onSaved(`Saved changes to ${values[config.fields[0].key].trim()}.`)
    } else {
      config.store.set((list) => [...list, { id: nextId(list), active, ...data } as Row])
      onSaved(`Added ${values[config.fields[0].key].trim()}.`)
    }
  }

  return (
    <Dialog
      size="md"
      title={row ? `Edit ${config.singular}` : `Add ${config.singular}`}
      onClose={onClose}
      actions={
        <>
          <button type="button" className={styles.ghost} onClick={onClose}>Cancel</button>
          <PillButton type="submit" form="master-form">{row ? 'Save changes' : `Add ${config.singular}`}</PillButton>
        </>
      }
    >
      <form id="master-form" className={styles.form} onSubmit={onSubmit} noValidate>
        {config.fields.map((f, i) => (
          <div key={f.key} className={i === 1 && config.fields.length === 3 ? styles.wide : undefined}>
            <TextField
              label={f.label}
              type={f.type === 'number' ? 'number' : 'text'}
              inputMode={f.type === 'number' ? 'numeric' : undefined}
              min={f.min}
              max={f.max}
              value={values[f.key]}
              error={errors[f.key]}
              autoFocus={i === 0}
              onChange={(e) => {
                setValues((v) => ({ ...v, [f.key]: e.target.value }))
                setErrors((x) => ({ ...x, [f.key]: '' }))
              }}
            />
          </div>
        ))}
        <label className={`${styles.check} ${styles.wide}`}>
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
          Active · people can choose it
        </label>
        {row && !active && (
          <p className={`${styles.note} ${styles.wide}`}>
            People who already have it keep it; it just won’t be offered to anyone new.
          </p>
        )}
      </form>
    </Dialog>
  )
}

export default function MasterDataPage({ kind }: { kind: keyof typeof CONFIG }) {
  const config = CONFIG[kind]
  usePageTitle(config.title)
  const rows = config.store.use()
  const users = userStore.use()
  const [filter, setFilter] = useState<Filter>('all')
  const [editing, setEditing] = useState<Row | 'new' | null>(null)
  const [message, setMessage] = useState('')

  const activeCount = rows.filter((r) => r.active).length
  const shown = filter === 'all' ? rows : rows.filter((r) => r.active === (filter === 'active'))
  const usage = (id: number) => users.filter((u) => u[config.userKey] === id).length

  const columns: Column<Row>[] = [
    ...config.fields.map((f, i): Column<Row> => ({
      key: f.key,
      label: f.label,
      sortValue: (r) => (f.type === 'number' ? Number(r[f.key]) : String(r[f.key])),
      render: (r) => (i === 0 ? <span className={styles.strong}>{String(r[f.key])}</span> : String(r[f.key])),
    })),
    { key: 'users', label: 'Users', sortValue: (r) => usage(r.id), render: (r) => usage(r.id) },
    {
      key: 'status',
      label: 'Status',
      sortValue: (r) => (r.active ? 0 : 1),
      render: (r) => <StatusBadge tone={r.active ? 'success' : 'neutral'}>{r.active ? 'Active' : 'Inactive'}</StatusBadge>,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'end',
      render: (r) => (
        <button type="button" className={styles.ghost} onClick={() => setEditing(r)} aria-label={`Edit ${String(r[config.fields[0].key])}`}>
          <Icon name="pencil" size={14} /> Edit
        </button>
      ),
    },
  ]

  return (
    <div className={styles.page}>
      <PageHeader
        title={config.title}
        description={config.description}
        aside={<PillButton icon="plus" onClick={() => setEditing('new')}>Add {config.singular}</PillButton>}
      />

      <section aria-label={`${config.title} list`}>
        <p role="status" className={styles.status}>{message}</p>
        <DataTable
          key={kind}
          caption={`${config.title} list`}
          columns={columns}
          rows={shown}
          rowKey={(r) => r.id}
          searchText={(r) => config.fields.map((f) => String(r[f.key])).join(' ')}
          searchLabel={`Search ${config.title.toLowerCase()}`}
          initialSort={{ key: config.fields[0].key, dir: 'asc' }}
          emptyTitle={`No ${config.title.toLowerCase()} found`}
          toolbar={
            <Segmented
              label="Show"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'All', count: rows.length },
                { value: 'active', label: 'Active', count: activeCount },
                { value: 'inactive', label: 'Inactive', count: rows.length - activeCount },
              ]}
            />
          }
        />
      </section>

      {editing && (
        <EditDialog
          config={config}
          row={editing === 'new' ? null : editing}
          rows={rows}
          onClose={() => setEditing(null)}
          onSaved={(text) => {
            setEditing(null)
            setMessage(text)
          }}
        />
      )}
    </div>
  )
}
