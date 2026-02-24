import { useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useApp } from '@/context/AppContext'
import { ACTION_STATUS_LABELS, type ActionStatus } from '@/types'

type TimingFilter = 'all' | 'overdue' | 'due_soon' | 'open' | 'completed'
type RegisterFilter = 'all' | 'risk'

interface ActionRow {
  actionId: string
  riskId: string
  riskRef: string
  riskTitle: string
  actionTitle: string
  assigneeId: string
  assigneeName: string
  dueDate: string
  dueDateValue: number
  status: ActionStatus
  evidenceCount: number
  registerType: 'Risk'
  overdue: boolean
  dueSoon: boolean
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

function parseDateOnly(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00`)
}

function formatDate(dateStr: string): string {
  return parseDateOnly(dateStr).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function isCompleted(status: ActionStatus): boolean {
  return status === 'completed' || status === 'verified'
}

function statusBadgeClass(status: ActionStatus): string {
  switch (status) {
    case 'draft':
      return 'badge-neutral'
    case 'in_progress':
      return 'badge-warning'
    case 'completed':
      return 'badge-success'
    case 'verified':
      return 'badge-primary'
    default:
      return 'badge-neutral'
  }
}

export function ActionsPage() {
  const { risks, allUsers, navigate } = useApp()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | ActionStatus>('all')
  const [ownerFilter, setOwnerFilter] = useState<'all' | string>('all')
  const [timingFilter, setTimingFilter] = useState<TimingFilter>('all')
  const [registerFilter, setRegisterFilter] = useState<RegisterFilter>('all')

  const actionRows = useMemo(() => {
    const today = startOfDay(new Date())
    const next7Days = addDays(today, 7)

    const rows: ActionRow[] = risks.flatMap((risk) => (
      risk.actions.map((action) => {
        const assignee = allUsers.find(user => user.id === action.assigneeId)
        const dueDate = parseDateOnly(action.dueDate)
        const done = isCompleted(action.status)
        const overdue = dueDate < today && !done
        const dueSoon = dueDate >= today && dueDate <= next7Days && !done

        return {
          actionId: action.id,
          riskId: risk.id,
          riskRef: risk.referenceNo,
          riskTitle: risk.title,
          actionTitle: action.title,
          assigneeId: action.assigneeId,
          assigneeName: assignee?.name ?? 'Unknown assignee',
          dueDate: action.dueDate,
          dueDateValue: dueDate.getTime(),
          status: action.status,
          evidenceCount: action.evidence.length,
          registerType: 'Risk',
          overdue,
          dueSoon,
        }
      })
    ))

    return rows.sort((a, b) => {
      if (a.overdue !== b.overdue) return a.overdue ? -1 : 1
      if (a.dueDateValue !== b.dueDateValue) return a.dueDateValue - b.dueDateValue
      return a.riskRef.localeCompare(b.riskRef)
    })
  }, [allUsers, risks])

  const ownerOptions = useMemo(() => {
    const owners = new Map<string, string>()
    for (const row of actionRows) {
      owners.set(row.assigneeId, row.assigneeName)
    }
    return Array.from(owners.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [actionRows])

  const filteredRows = useMemo(() => {
    let result = actionRows

    if (statusFilter !== 'all') {
      result = result.filter(row => row.status === statusFilter)
    }

    if (ownerFilter !== 'all') {
      result = result.filter(row => row.assigneeId === ownerFilter)
    }

    if (timingFilter !== 'all') {
      switch (timingFilter) {
        case 'overdue':
          result = result.filter(row => row.overdue)
          break
        case 'due_soon':
          result = result.filter(row => row.dueSoon)
          break
        case 'open':
          result = result.filter(row => !isCompleted(row.status))
          break
        case 'completed':
          result = result.filter(row => isCompleted(row.status))
          break
        default:
          break
      }
    }

    if (registerFilter !== 'all') {
      const registerLabel = registerFilter === 'risk' ? 'Risk' : registerFilter
      result = result.filter(row => row.registerType === registerLabel)
    }

    if (search.trim()) {
      const query = search.trim().toLowerCase()
      result = result.filter(row => (
        row.actionTitle.toLowerCase().includes(query) ||
        row.riskRef.toLowerCase().includes(query) ||
        row.riskTitle.toLowerCase().includes(query) ||
        row.assigneeName.toLowerCase().includes(query)
      ))
    }

    return result
  }, [actionRows, ownerFilter, registerFilter, search, statusFilter, timingFilter])

  const kpis = useMemo(() => ({
    open: actionRows.filter(row => !isCompleted(row.status)).length,
    overdue: actionRows.filter(row => row.overdue).length,
    dueSoon: actionRows.filter(row => row.dueSoon).length,
    completed: actionRows.filter(row => isCompleted(row.status)).length,
  }), [actionRows])

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Actions</h1>
          <p className="page-subtitle">
            {filteredRows.length} action{filteredRows.length !== 1 ? 's' : ''} shown
          </p>
        </div>
      </div>

      <div className="actions-summary-strip">
        <div className="actions-summary-chip">
          <span className="actions-summary-label">Open</span>
          <span className="actions-summary-value">{kpis.open}</span>
        </div>
        <div className={`actions-summary-chip${kpis.overdue > 0 ? ' actions-summary-chip-critical' : ''}`}>
          <span className="actions-summary-label">Overdue</span>
          <span className="actions-summary-value">{kpis.overdue}</span>
        </div>
        <div className={`actions-summary-chip${kpis.dueSoon > 0 ? ' actions-summary-chip-warning' : ''}`}>
          <span className="actions-summary-label">Due Soon (7d)</span>
          <span className="actions-summary-value">{kpis.dueSoon}</span>
        </div>
        <div className="actions-summary-chip">
          <span className="actions-summary-label">Completed / Verified</span>
          <span className="actions-summary-value">{kpis.completed}</span>
        </div>
      </div>

      <div className="data-card">
        <div className="actions-filter-row">
          <Input
            className="actions-filter-search"
            placeholder="Search action, risk ref, risk title, owner…"
            value={search}
            onChange={event => setSearch(event.target.value)}
          />

          <Select value={statusFilter} onValueChange={value => setStatusFilter(value as 'all' | ActionStatus)}>
            <SelectTrigger className="actions-filter-select">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {(Object.keys(ACTION_STATUS_LABELS) as ActionStatus[]).map(status => (
                <SelectItem key={status} value={status}>
                  {ACTION_STATUS_LABELS[status]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={ownerFilter} onValueChange={value => setOwnerFilter(value)}>
            <SelectTrigger className="actions-filter-select">
              <SelectValue placeholder="All Owners" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Owners</SelectItem>
              {ownerOptions.map(owner => (
                <SelectItem key={owner.id} value={owner.id}>{owner.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={timingFilter} onValueChange={value => setTimingFilter(value as TimingFilter)}>
            <SelectTrigger className="actions-filter-select">
              <SelectValue placeholder="All Timing" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Timing</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
              <SelectItem value="due_soon">Due Soon</SelectItem>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>

          <Select value={registerFilter} onValueChange={value => setRegisterFilter(value as RegisterFilter)}>
            <SelectTrigger className="actions-filter-select">
              <SelectValue placeholder="All Registers" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Registers</SelectItem>
              <SelectItem value="risk">Risk</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="data-card-content">
          {actionRows.length === 0 ? (
            <div className="empty-state">
              <CheckCircle2 className="empty-state-icon icon-lg" />
              <p className="empty-state-text">No actions have been recorded yet.</p>
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="empty-state">
              <AlertCircle className="empty-state-icon icon-lg" />
              <p className="empty-state-text">No actions match the current filters.</p>
            </div>
          ) : (
            <div className="actions-table-wrap">
              <Table className="dense-table actions-register-table">
                <TableHeader>
                  <TableRow>
                    <TableHead className="actions-col-action">Action</TableHead>
                    <TableHead className="actions-col-ref">Risk Ref</TableHead>
                    <TableHead className="actions-col-risk-title">Risk Title</TableHead>
                    <TableHead className="actions-col-owner">Owner</TableHead>
                    <TableHead className="actions-col-due">Due Date</TableHead>
                    <TableHead className="actions-col-status">Status</TableHead>
                    <TableHead className="actions-col-evidence">Evidence</TableHead>
                    <TableHead className="table-actions-header actions-col-actions">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRows.map(row => (
                    <TableRow key={row.actionId}>
                      <TableCell className="actions-col-action">
                        <span className="cell-truncate" title={row.actionTitle}>{row.actionTitle}</span>
                      </TableCell>
                      <TableCell className="actions-col-ref">
                        <span className="ref-cell">{row.riskRef}</span>
                      </TableCell>
                      <TableCell className="actions-col-risk-title">
                        <span className="cell-truncate" title={row.riskTitle}>{row.riskTitle}</span>
                      </TableCell>
                      <TableCell className="actions-col-owner">
                        <span className="cell-truncate" title={row.assigneeName}>{row.assigneeName}</span>
                      </TableCell>
                      <TableCell className="actions-col-due">
                        <div className="actions-due-cell">
                          <span className={row.overdue ? 'overdue-date' : ''}>{formatDate(row.dueDate)}</span>
                          {row.overdue && <span className="badge badge-overdue">Overdue</span>}
                          {!row.overdue && row.dueSoon && <span className="badge badge-warning">Due soon</span>}
                        </div>
                      </TableCell>
                      <TableCell className="actions-col-status">
                        <span className={`badge ${statusBadgeClass(row.status)} actions-status-badge`}>
                          {ACTION_STATUS_LABELS[row.status]}
                        </span>
                      </TableCell>
                      <TableCell className="actions-col-evidence">
                        <span className="cell-subtle actions-evidence-text">
                          {row.evidenceCount} file{row.evidenceCount !== 1 ? 's' : ''}
                        </span>
                      </TableCell>
                      <TableCell className="table-actions-cell actions-col-actions">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="table-action-btn" aria-label="Action row menu">
                              <MoreHorizontal className="icon-xs" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => navigate({ page: 'register-detail', riskId: row.riskId })}
                            >
                              View Risk
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
