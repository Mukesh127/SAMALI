import { useState, type FormEvent } from 'react'
import DataTable, { type Column } from '../../components/portal/DataTable'
import Dialog from '../../components/portal/Dialog'
import PageHeader from '../../components/portal/PageHeader'
import SectionHead from '../../components/portal/SectionHead'
import Segmented from '../../components/portal/Segmented'
import StatusBadge from '../../components/portal/StatusBadge'
import PillButton from '../../components/ui/PillButton'
import SelectField from '../../components/ui/SelectField'
import Icon from '../../components/ui/Icon'
import { usePortal } from '../../components/layout/PortalLayout'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatDate } from '../../data/dashboard'
import { APP_NAMES, designationStore, divisionStore, eligibleApps, officeStore, type AppName } from '../../data/masters'
import { resolveUser, updateUser, type CurrentUser } from '../../data/session'
import {
  ROLES,
  attemptStore,
  isLocked,
  maskEmail,
  registrationStore,
  unlockAccount,
  userStore,
  type Role,
  type UserRecord,
} from '../../data/users'
import RegistrationRequests from './RegistrationRequests'
import styles from './Admin.module.css'

type Filter = 'all' | 'Active' | 'Inactive'

function EditUserDialog({ user, selfUsername, onClose, onSaved }: {
  user: CurrentUser
  selfUsername: string
  onClose: () => void
  onSaved: (message: string) => void
}) {
  const designations = designationStore.use()
  const divisions = divisionStore.use()
  const offices = officeStore.use()
  const attempts = attemptStore.use()
  const [role, setRole] = useState<Role>(user.role)
  const [status, setStatus] = useState(user.status)
  const [designationId, setDesignationId] = useState(String(user.designationId))
  const [divisionId, setDivisionId] = useState(String(user.divisionId))
  const [officeId, setOfficeId] = useState(String(user.officeId))
  const [parichay, setParichay] = useState(user.parichay)
  const [custom, setCustom] = useState(Boolean(user.appAccess))
  const [apps, setApps] = useState<AppName[]>(user.apps)
  const isSelf = user.username === selfUsername
  const locked = isLocked(attempts[user.username])

  const payLevel = designations.find((d) => d.id === Number(designationId))?.payLevel
  const byPayLevel = eligibleApps(payLevel, parichay)

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const changes: Partial<UserRecord> = {
      role,
      status,
      designationId: Number(designationId),
      divisionId: Number(divisionId),
      officeId: Number(officeId),
      parichay,
      appAccess: custom ? APP_NAMES.filter((a) => apps.includes(a)) : undefined,
    }
    updateUser(user.username, changes)
    onSaved(`${user.fullName}’s account was updated.`)
  }

  return (
    <Dialog
      size="lg"
      title={user.fullName}
      description={<><span className={styles.mono}>{user.username}</span> · {maskEmail(user.email)} · joined SAMALI {formatDate(user.joinedSamali)}</>}
      onClose={onClose}
      actions={
        <>
          <button type="button" className={styles.ghost} onClick={onClose}>Cancel</button>
          <PillButton type="submit" form="edit-user">Save changes</PillButton>
        </>
      }
    >
      {locked && (
        <p className={styles.note} role="note">
          This account is locked after too many failed sign-ins.{' '}
          <button
            type="button"
            className={styles.textLink}
            onClick={() => {
              unlockAccount(user.username)
              onSaved(`${user.fullName}’s account was unlocked.`)
            }}
          >
            Unlock now
          </button>
        </p>
      )}
      <form id="edit-user" className={styles.form} onSubmit={onSubmit}>
        <SelectField label="Role" value={role} onChange={(e) => setRole(e.target.value as Role)} disabled={isSelf}>
          {ROLES.map((r) => <option key={r}>{r}</option>)}
        </SelectField>
        <SelectField
          label="Account status"
          value={status}
          onChange={(e) => setStatus(e.target.value as UserRecord['status'])}
          disabled={isSelf}
        >
          <option value="Active">Active</option>
          <option value="Inactive">Inactive · retired or transferred</option>
        </SelectField>
        <SelectField label="Designation" value={designationId} onChange={(e) => setDesignationId(e.target.value)}>
          {designations.filter((d) => d.active || String(d.id) === designationId).map((d) => (
            <option key={d.id} value={d.id}>{d.fullName} · level {d.payLevel}</option>
          ))}
        </SelectField>
        <SelectField label="Division" value={divisionId} onChange={(e) => setDivisionId(e.target.value)}>
          {divisions.filter((d) => d.active || String(d.id) === divisionId).map((d) => (
            <option key={d.id} value={d.id}>{d.short}</option>
          ))}
        </SelectField>
        <SelectField label="Office location" value={officeId} onChange={(e) => setOfficeId(e.target.value)}>
          {offices.filter((o) => o.active || String(o.id) === officeId).map((o) => (
            <option key={o.id} value={o.id}>{o.name}</option>
          ))}
        </SelectField>
        <label className={`${styles.check} ${styles.wide}`}>
          <input type="checkbox" checked={parichay} onChange={(e) => setParichay(e.target.checked)} />
          Has a Parichay account
        </label>

        <fieldset className={`${styles.fieldset} ${styles.wide}`}>
          <legend>Application access</legend>
          <label className={styles.check}>
            <input
              type="radio"
              name="access"
              checked={!custom}
              onChange={() => setCustom(false)}
            />
            Follow pay level · {byPayLevel.join(', ')}
          </label>
          <label className={styles.check}>
            <input
              type="radio"
              name="access"
              checked={custom}
              onChange={() => {
                setCustom(true)
                setApps(byPayLevel)
              }}
            />
            Choose applications
          </label>
          {custom && (
            <div className={styles.checks}>
              {APP_NAMES.map((a) => (
                <label key={a} className={styles.check}>
                  <input
                    type="checkbox"
                    checked={apps.includes(a)}
                    onChange={(e) => setApps((list) => (e.target.checked ? [...list, a] : list.filter((x) => x !== a)))}
                  />
                  {a}
                </label>
              ))}
            </div>
          )}
        </fieldset>
        {isSelf && <p className={`${styles.note} ${styles.wide}`}>You can’t change your own role or deactivate yourself.</p>}
      </form>
    </Dialog>
  )
}

export default function ManageUsersPage() {
  usePageTitle('Manage users')
  const { user: me } = usePortal()
  const users = userStore.use()
  const designations = designationStore.use()
  const divisions = divisionStore.use()
  const offices = officeStore.use()
  const registrations = registrationStore.use()
  const attempts = attemptStore.use()
  const [filter, setFilter] = useState<Filter>('all')
  const [editing, setEditing] = useState<string | null>(null)
  const [message, setMessage] = useState('')

  const resolved = users.map((u) => resolveUser(u, designations, divisions, offices))
  const active = resolved.filter((u) => u.status === 'Active').length
  const pending = registrations.filter((r) => r.state === 'Pending').length
  const rows = filter === 'all' ? resolved : resolved.filter((u) => u.status === filter)
  const editingUser = resolved.find((u) => u.username === editing)

  const columns: Column<CurrentUser>[] = [
    {
      key: 'name',
      label: 'Name',
      sortValue: (u) => u.fullName,
      render: (u) => (
        <>
          <span className={styles.strong}>{u.fullName}</span>
          <br />
          <span className={`${styles.mono} ${styles.muted}`}>{u.username}</span>
        </>
      ),
    },
    { key: 'designation', label: 'Designation', sortValue: (u) => u.designation?.short ?? '', render: (u) => u.designation?.short ?? '—' },
    { key: 'division', label: 'Division', sortValue: (u) => u.division?.code ?? '', render: (u) => u.division?.code ?? '—' },
    { key: 'role', label: 'Role', sortValue: (u) => u.role, render: (u) => u.role },
    { key: 'apps', label: 'Applications', render: (u) => u.apps.join(', ') || 'None' },
    { key: 'updated', label: 'Updated', sortValue: (u) => Date.parse(u.updatedAt), render: (u) => formatDate(u.updatedAt) },
    {
      key: 'status',
      label: 'Status',
      sortValue: (u) => u.status,
      render: (u) =>
        isLocked(attempts[u.username]) ? (
          <StatusBadge tone="danger">Locked</StatusBadge>
        ) : (
          <StatusBadge tone={u.status === 'Active' ? 'success' : 'neutral'}>{u.status}</StatusBadge>
        ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'end',
      render: (u) => (
        <button type="button" className={styles.ghost} onClick={() => setEditing(u.username)} aria-label={`Edit ${u.fullName}`}>
          <Icon name="pencil" size={14} /> Edit
        </button>
      ),
    },
  ]

  return (
    <div className={styles.page}>
      <PageHeader title="Manage users" description="Approve registrations, set roles and application access, and deactivate officials who have retired or been transferred." />

      <section aria-label="Users at a glance">
        <ul className={styles.stats}>
          {[
            { value: users.length, label: 'Total users' },
            { value: active, label: 'Active users' },
            { value: users.length - active, label: 'Inactive users' },
            { value: pending, label: 'New user requests', warn: pending > 0 },
          ].map((s) => (
            <li key={s.label}>
              <div className={`${styles.stat} ${s.warn ? styles.statWarn : ''}`}>
                <span className={styles.statValue}>{s.value}</span>
                <span className={styles.statLabel}>{s.label}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="new-requests">
        <SectionHead id="new-requests" title="New user requests" />
        <RegistrationRequests />
      </section>

      <section aria-labelledby="all-users">
        <SectionHead id="all-users" title="All users" />
        <p role="status" className={styles.status}>{message}</p>
        <DataTable
          caption="All users"
          columns={columns}
          rows={rows}
          rowKey={(u) => u.username}
          searchText={(u) => `${u.fullName} ${u.username} ${u.email} ${u.designation?.fullName} ${u.division?.short}`}
          searchLabel="Search by name, username or division"
          initialSort={{ key: 'updated', dir: 'desc' }}
          emptyTitle="No users found"
          toolbar={
            <Segmented
              label="Show"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'All', count: resolved.length },
                { value: 'Active', label: 'Active', count: active },
                { value: 'Inactive', label: 'Inactive', count: resolved.length - active },
              ]}
            />
          }
        />
      </section>

      {editingUser && (
        <EditUserDialog
          user={editingUser}
          selfUsername={me.username}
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
