import { useMemo, useState, type KeyboardEvent } from 'react'
import { AlertCircle, AlertTriangle, MoreHorizontal, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useApp } from '@/context/AppContext'
import {
  isTestOverdue,
  CONTINGENCY_STATUS_LABELS,
  TEST_FREQUENCY_LABELS,
  type ContingencyStatus,
} from '@/types'
import { ContingencyStatusBadge } from '@/components/contingency/ContingencyStatusBadge'
import { ContingencyFormSheet } from '@/components/contingency/ContingencyFormSheet'

function formatDate(date?: string): string {
  if (!date) return '—'
  return new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function onRowKeyNavigate(event: KeyboardEvent<HTMLTableRowElement>, go: () => void) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    go()
  }
}

export function ContingencyRegister() {
  const { contingencyPlans, allUsers, currentUser, navigate, stats } = useApp()

  const [formOpen, setFormOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | ContingencyStatus>('all')
  const [overdueFilter, setOverdueFilter] = useState<'all' | 'overdue'>('all')
  const [ownerFilter, setOwnerFilter] = useState<'all' | string>('all')

  const canCreate = currentUser.role === 'expert' || currentUser.role === 'admin'

  const owners = useMemo(() => {
    const ids = Array.from(new Set(contingencyPlans.map(p => p.ownerId)))
    return ids
      .map(id => ({ id, name: allUsers.find(u => u.id === id)?.name ?? id }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [contingencyPlans, allUsers])

  const filtered = useMemo(() => {
    let result = contingencyPlans

    if (statusFilter === 'all') {
      result = result.filter(p => p.status !== 'archived')
    } else {
      result = result.filter(p => p.status === statusFilter)
    }

    if (overdueFilter === 'overdue') {
      result = result.filter(p => isTestOverdue(p))
    }

    if (ownerFilter !== 'all') {
      result = result.filter(p => p.ownerId === ownerFilter)
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase()
      result = result.filter(p =>
        p.criticalActivity.toLowerCase().includes(q) ||
        p.scenario.toLowerCase().includes(q) ||
        p.referenceNo.toLowerCase().includes(q)
      )
    }

    // Sort: overdue first, then by next test due ascending
    return [...result].sort((a, b) => {
      const aOverdue = isTestOverdue(a)
      const bOverdue = isTestOverdue(b)
      if (aOverdue && !bOverdue) return -1
      if (!aOverdue && bOverdue) return 1
      return a.nextTestDue.localeCompare(b.nextTestDue)
    })
  }, [contingencyPlans, statusFilter, overdueFilter, ownerFilter, search])

  const activeCount = contingencyPlans.filter(p => p.status === 'active').length
  const monitoringCount = contingencyPlans.filter(p => p.status === 'monitoring').length

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Contingency Plans</h1>
          <p className="page-subtitle">
            {activeCount + monitoringCount} active/monitoring plan{activeCount + monitoringCount !== 1 ? 's' : ''}
            {stats.overdueTests > 0 && (
              <span className="contingency-overdue-chip">
                {stats.overdueTests} test{stats.overdueTests !== 1 ? 's' : ''} overdue
              </span>
            )}
          </p>
        </div>
        <div className="page-header-actions">
          {canCreate && (
            <Button onClick={() => setFormOpen(true)}>
              <Plus className="icon-sm" /> New Plan
            </Button>
          )}
        </div>
      </div>

      {stats.overdueTests > 0 && (
        <Alert variant="destructive" className="contingency-overdue-alert">
          <AlertTriangle className="icon-sm" />
          <AlertDescription>
            <strong>{stats.overdueTests} contingency plan{stats.overdueTests !== 1 ? 's have' : ' has'} overdue tests</strong>
            {' '}— assurance failure. Tests must be completed and recorded to maintain compliance.
          </AlertDescription>
        </Alert>
      )}

      <div className="data-card">
        <div className="filter-bar">
          <Input
            className="filter-search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search ref, activity, scenario…"
          />

          <Select value={statusFilter} onValueChange={v => setStatusFilter(v as 'all' | ContingencyStatus)}>
            <SelectTrigger className="filter-select-medium">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All (exc. Archived)</SelectItem>
              {(Object.entries(CONTINGENCY_STATUS_LABELS) as [ContingencyStatus, string][]).map(([key, label]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={overdueFilter} onValueChange={v => setOverdueFilter(v as 'all' | 'overdue')}>
            <SelectTrigger className="filter-select-medium">
              <SelectValue placeholder="All Tests" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Tests</SelectItem>
              <SelectItem value="overdue">Overdue Tests Only</SelectItem>
            </SelectContent>
          </Select>

          <Select value={ownerFilter} onValueChange={v => setOwnerFilter(v)}>
            <SelectTrigger className="filter-select-wide">
              <SelectValue placeholder="All Owners" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Owners</SelectItem>
              {owners.map(o => (
                <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="data-card-content">
          {filtered.length === 0 ? (
            <div className="empty-state">
              <AlertCircle className="empty-state-icon icon-md" />
              <p className="empty-state-text">No contingency plans match the current filters.</p>
            </div>
          ) : (
            <Table className="dense-table">
              <TableHeader>
                <TableRow>
                  <TableHead className="register-col-ref">Plan ID</TableHead>
                  <TableHead>Critical Activity</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Test Frequency</TableHead>
                  <TableHead>Last Test Date</TableHead>
                  <TableHead>Next Test Due</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="table-actions-header">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(plan => {
                  const owner = allUsers.find(u => u.id === plan.ownerId)
                  const overdue = isTestOverdue(plan)
                  return (
                    <TableRow
                      key={plan.id}
                      className="table-row-clickable"
                      tabIndex={0}
                      onClick={() => navigate({ page: 'contingency-detail', contingencyId: plan.id })}
                      onKeyDown={event => onRowKeyNavigate(event, () => navigate({ page: 'contingency-detail', contingencyId: plan.id }))}
                    >
                      <TableCell>
                        <span className="ref-cell">{plan.referenceNo}</span>
                      </TableCell>
                      <TableCell>
                        <span className="cell-truncate" title={plan.criticalActivity}>{plan.criticalActivity}</span>
                      </TableCell>
                      <TableCell>
                        <span className="cell-truncate" title={owner?.name ?? '—'}>{owner?.name ?? '—'}</span>
                      </TableCell>
                      <TableCell>{TEST_FREQUENCY_LABELS[plan.testFrequency]}</TableCell>
                      <TableCell>{formatDate(plan.lastTestDate)}</TableCell>
                      <TableCell>
                        <span className={overdue ? 'overdue-date' : ''}>
                          {formatDate(plan.nextTestDue)}
                        </span>
                        {overdue && <span className="badge badge-overdue" style={{ marginLeft: '0.375rem' }}>OVERDUE</span>}
                      </TableCell>
                      <TableCell><ContingencyStatusBadge status={plan.status} /></TableCell>
                      <TableCell className="table-actions-cell" onClick={e => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="table-action-btn"
                              aria-label="Plan actions"
                            >
                              <MoreHorizontal className="icon-xs" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => navigate({ page: 'contingency-detail', contingencyId: plan.id })}
                            >
                              View
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </div>
      </div>

      <ContingencyFormSheet open={formOpen} onOpenChange={setFormOpen} />
    </div>
  )
}
