import { useState, useMemo } from 'react'
import { Plus, AlertTriangle, ArrowUpDown, ArrowUp, ArrowDown, AlertCircle, MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { Alert } from '@/components/ui/alert'
import { useApp } from '@/context/AppContext'
import { ContingencyStatusBadge } from '@/components/contingency/ContingencyStatusBadge'
import { isTestOverdue, TEST_FREQUENCY_LABELS, type ContingencyStatus } from '@/types'
import { ContingencyFormSheet } from '@/components/contingency/ContingencyFormSheet'

function formatDate(dateStr?: string): string {
    if (!dateStr) return '—'
    return new Date(dateStr).toLocaleDateString('en-GB')
}

// ── Helpers ────────────────────────────────────────────────────────────────────

type SortKey = 'ref' | 'nextTestDue' | 'status'
type SortDir = 'asc' | 'desc'

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey; sortDir: SortDir }) {
    if (col !== sortKey) return <ArrowUpDown className="icon-xs" strokeOpacity={0.4} />
    return sortDir === 'asc'
        ? <ArrowUp className="icon-xs" />
        : <ArrowDown className="icon-xs" />
}

export function ContingencyRegister() {
    const { contingencyPlans, stats, allUsers, currentUser, navigate } = useApp()

    // ── Form Sheet State ────────────────────────────────────────────────────────
    const [sheetOpen, setSheetOpen] = useState(false)

    // ── Filters ──────────────────────────────────────────────────────────────────
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState<'all' | ContingencyStatus>('all')
    const [ownerFilter, setOwnerFilter] = useState<'all' | string>('all')
    const [testsFilter, setTestsFilter] = useState<'all' | 'overdue'>('all')

    const owners = useMemo(() => Array.from(new Set(contingencyPlans.map(p => p.ownerId))), [contingencyPlans])

    // ── Sort ──────────────────────────────────────────────────────────────────────
    const [sortKey, setSortKey] = useState<SortKey>('nextTestDue')
    const [sortDir, setSortDir] = useState<SortDir>('asc')

    function toggleSort(key: SortKey) {
        if (sortKey === key) {
            setSortDir(d => d === 'asc' ? 'desc' : 'asc')
        } else {
            setSortKey(key)
            setSortDir('asc') // Default asc for nextTestDue
        }
    }

    // ── Filter & Sort ───────────────────────────────────────────────────────────
    const filteredPlans = useMemo(() => {
        let result = contingencyPlans

        // By default hide archived unless statusFilter is 'archived' or 'all'
        if (statusFilter !== 'all') {
            result = result.filter(p => p.status === statusFilter)
        } else {
            result = result.filter(p => p.status !== 'archived')
        }

        if (ownerFilter !== 'all') {
            result = result.filter(p => p.ownerId === ownerFilter)
        }

        if (testsFilter === 'overdue') {
            result = result.filter(p => isTestOverdue(p))
        }

        if (search.trim()) {
            const q = search.toLowerCase()
            result = result.filter(p =>
                p.criticalActivity.toLowerCase().includes(q) ||
                p.scenario.toLowerCase().includes(q) ||
                p.referenceNo.toLowerCase().includes(q)
            )
        }

        result = [...result].sort((a, b) => {
            // Overdue tests always bubble to top
            const aOverdue = isTestOverdue(a)
            const bOverdue = isTestOverdue(b)
            if (aOverdue && !bOverdue) return -1
            if (!aOverdue && bOverdue) return 1

            let cmp = 0
            switch (sortKey) {
                case 'ref':
                    cmp = a.referenceNo.localeCompare(b.referenceNo)
                    break
                case 'nextTestDue': {
                    // Handle missing dates by placing them at end
                    const tA = a.nextTestDue ? new Date(a.nextTestDue).getTime() : Infinity
                    const tB = b.nextTestDue ? new Date(b.nextTestDue).getTime() : Infinity
                    cmp = tA - tB
                    break
                }
                case 'status':
                    cmp = a.status.localeCompare(b.status)
                    break
            }
            return sortDir === 'asc' ? cmp : -cmp
        })

        return result
    }, [contingencyPlans, search, statusFilter, ownerFilter, testsFilter, sortKey, sortDir])

    const canCreate = currentUser.role === 'expert' || currentUser.role === 'admin'

    return (
        <div>
            {/* Page header */}
            <div className="page-header">
                <div>
                    <h1 className="page-title">Contingency Plans</h1>
                    <p className="page-subtitle">
                        {stats.activePlans} active/monitoring plans
                    </p>
                </div>
                <div className="page-header-actions">
                    {canCreate && (
                        <Button onClick={() => setSheetOpen(true)}>
                            <Plus className="icon-sm" /> New Plan
                        </Button>
                    )}
                </div>
            </div>

            {stats.overdueTests > 0 && (
                <div className="detail-main">
                    <Alert variant="destructive">
                        <AlertTriangle className="icon-md" />
                        <div className="user-name">
                            {stats.overdueTests} contingency plan{stats.overdueTests !== 1 ? 's' : ''} have overdue tests — assurance failure. Tests must be completed and recorded to maintain compliance.
                        </div>
                    </Alert>
                </div>
            )}

            {/* Filter bar + table card */}
            <div className="data-card">
                {/* Filters */}
                <div className="filter-bar">
                    <Input
                        className="filter-search"
                        placeholder="Search ref, activity, scenario…"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />

                    <Select value={statusFilter} onValueChange={v => setStatusFilter(v as typeof statusFilter)}>
                        <SelectTrigger>
                            <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All (exc. Archived)</SelectItem>
                            <SelectItem value="draft">Draft</SelectItem>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="monitoring">Monitoring</SelectItem>
                            <SelectItem value="archived">Archived</SelectItem>
                            <SelectItem value="suspended">Suspended</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select value={testsFilter} onValueChange={v => setTestsFilter(v as typeof testsFilter)}>
                        <SelectTrigger>
                            <SelectValue placeholder="Test Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Tests</SelectItem>
                            <SelectItem value="overdue">Overdue Only</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select value={ownerFilter} onValueChange={v => setOwnerFilter(v)}>
                        <SelectTrigger>
                            <SelectValue placeholder="Owner" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Owners</SelectItem>
                            {owners.map(id => {
                                const u = allUsers.find(user => user.id === id)
                                return <SelectItem key={id} value={id}>{u?.name || id}</SelectItem>
                            })}
                        </SelectContent>
                    </Select>
                </div>

                {/* Table */}
                <div className="data-card-content">
                    {filteredPlans.length === 0 ? (
                        <div className="empty-state">
                            <AlertCircle className="empty-state-icon icon-lg" />
                            <p className="empty-state-text">No plans match the current filters.</p>
                        </div>
                    ) : (
                        <Table className="dense-table">
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="sortable-col" onClick={() => toggleSort('ref')}>
                                        <div className="table-user">
                                            Plan ID <SortIcon col="ref" sortKey={sortKey} sortDir={sortDir} />
                                        </div>
                                    </TableHead>
                                    <TableHead>Critical Activity</TableHead>
                                    <TableHead>Scenario / Trigger</TableHead>
                                    <TableHead>Owner</TableHead>
                                    <TableHead>Test Frequency</TableHead>
                                    <TableHead>Last Test</TableHead>
                                    <TableHead className="sortable-col" onClick={() => toggleSort('nextTestDue')}>
                                        <div className="table-user">
                                            Next Test Due <SortIcon col="nextTestDue" sortKey={sortKey} sortDir={sortDir} />
                                        </div>
                                    </TableHead>
                                    <TableHead className="sortable-col" onClick={() => toggleSort('status')}>
                                        <div className="table-user">
                                            Status <SortIcon col="status" sortKey={sortKey} sortDir={sortDir} />
                                        </div>
                                    </TableHead>
                                    <TableHead className="table-actions-header">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredPlans.map(plan => {
                                    const owner = allUsers.find(u => u.id === plan.ownerId)
                                    const trcOverdue = isTestOverdue(plan)
                                    return (
                                        <TableRow
                                            key={plan.id}
                                            className="queue-item"
                                            onClick={() => navigate({ page: 'contingency-detail', contingencyId: plan.id })}
                                        >
                                            <TableCell>
                                                <span className="queue-ref">
                                                    {plan.referenceNo}
                                                </span>
                                            </TableCell>
                                            <TableCell>
                                                <div className="user-name">
                                                    {plan.criticalActivity}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div>
                                                    {plan.scenario}
                                                </div>
                                            </TableCell>
                                            <TableCell>{owner?.name || '—'}</TableCell>
                                            <TableCell>{TEST_FREQUENCY_LABELS[plan.testFrequency]}</TableCell>
                                            <TableCell>{formatDate(plan.lastTestDate)}</TableCell>
                                            <TableCell>
                                                {trcOverdue ? (
                                                    <span className="badge badge-critical">OVERDUE • {formatDate(plan.nextTestDue)}</span>
                                                ) : (
                                                    formatDate(plan.nextTestDue)
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <ContingencyStatusBadge status={plan.status} />
                                            </TableCell>
                                            <TableCell className="table-actions-cell" onClick={e => e.stopPropagation()}>
                                                <Button variant="ghost" size="icon" className="table-action-btn" aria-label="Actions" onClick={() => navigate({ page: 'contingency-detail', contingencyId: plan.id })}>
                                                    <MoreHorizontal className="icon-xs" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    )
                                })}
                            </TableBody>
                        </Table>
                    )}
                </div>
            </div>

            <ContingencyFormSheet open={sheetOpen} onOpenChange={setSheetOpen} planId="new" />
        </div>
    )
}
