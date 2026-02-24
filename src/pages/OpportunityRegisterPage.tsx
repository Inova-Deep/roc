import { useMemo, useState, type KeyboardEvent } from 'react'
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  MoreHorizontal,
  Plus,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from '@/components/ui/tooltip'
import { useApp } from '@/context/AppContext'
import {
  BENEFIT_LABELS,
  FEASIBILITY_LABELS,
  OPPORTUNITY_CATEGORY_LABELS,
  OPPORTUNITY_CATEGORY_RANK,
  OPPORTUNITY_STATUS_LABELS,
  type OpportunityCategory,
  type OpportunityStatus,
} from '@/types'
import { CategoryBadge } from '@/components/opportunity/CategoryBadge'
import { OpportunityStatusBadge } from '@/components/opportunity/OpportunityStatusBadge'
import { OpportunityFormSheet } from '@/components/opportunity/OpportunityFormSheet'

function formatDate(date?: string): string {
  if (!date) return '—'
  return new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function isTargetOverdue(date: string | undefined, status: OpportunityStatus): boolean {
  if (!date) return false
  if (status !== 'active' && status !== 'in_delivery') return false
  return new Date(date) < new Date()
}

type SortKey = 'score' | 'category' | 'targetDue' | 'status'
type SortDir = 'asc' | 'desc'

const STATUS_SORT_ORDER: Record<OpportunityStatus, number> = {
  draft: 1,
  active: 2,
  in_delivery: 3,
  pending_closure_approval: 4,
  closed: 5,
  archived: 6,
}

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey; sortDir: SortDir }) {
  if (col !== sortKey) return <ArrowUpDown className="icon-xs sort-icon-muted" />
  return sortDir === 'asc' ? <ArrowUp className="icon-xs" /> : <ArrowDown className="icon-xs" />
}

function onRowKeyNavigate(event: KeyboardEvent<HTMLTableRowElement>, go: () => void) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    go()
  }
}

export function OpportunityRegister() {
  const { opportunities, allUsers, currentUser, navigate } = useApp()

  const [formOpen, setFormOpen] = useState(false)
  const [editingOpportunityId, setEditingOpportunityId] = useState<string | undefined>(undefined)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | OpportunityStatus>('all')
  const [categoryFilter, setCategoryFilter] = useState<'all' | OpportunityCategory>('all')
  const [ownerFilter, setOwnerFilter] = useState<'all' | string>('all')

  const [sortKey, setSortKey] = useState<SortKey>('score')
  const [sortDir, setSortDir] = useState<SortDir>('desc')

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'))
      return
    }
    setSortKey(key)
    setSortDir(key === 'targetDue' ? 'asc' : 'desc')
  }

  const owners = useMemo(() => {
    const ownerIds = Array.from(new Set(opportunities.map(o => o.ownerId)))
    return ownerIds
      .map(id => ({ id, name: allUsers.find(user => user.id === id)?.name ?? id }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [opportunities, allUsers])

  const filtered = useMemo(() => {
    let result = opportunities

    if (statusFilter === 'all') {
      result = result.filter(o => o.status !== 'archived')
    } else {
      result = result.filter(o => o.status === statusFilter)
    }

    if (categoryFilter !== 'all') {
      result = result.filter(o => o.category === categoryFilter)
    }

    if (ownerFilter !== 'all') {
      result = result.filter(o => o.ownerId === ownerFilter)
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase()
      result = result.filter(o =>
        o.description.toLowerCase().includes(q) ||
        o.referenceNo.toLowerCase().includes(q) ||
        o.processFunction.toLowerCase().includes(q)
      )
    }

    result = [...result].sort((a, b) => {
      let cmp = 0
      switch (sortKey) {
        case 'score':
          cmp = a.score - b.score
          break
        case 'category':
          cmp = OPPORTUNITY_CATEGORY_RANK[a.category] - OPPORTUNITY_CATEGORY_RANK[b.category]
          break
        case 'targetDue': {
          const aTime = a.targetDueDate ? new Date(a.targetDueDate).getTime() : Number.POSITIVE_INFINITY
          const bTime = b.targetDueDate ? new Date(b.targetDueDate).getTime() : Number.POSITIVE_INFINITY
          cmp = aTime - bTime
          break
        }
        case 'status':
          cmp = STATUS_SORT_ORDER[a.status] - STATUS_SORT_ORDER[b.status]
          break
      }
      return sortDir === 'asc' ? cmp : -cmp
    })

    return result
  }, [
    opportunities,
    statusFilter,
    categoryFilter,
    ownerFilter,
    search,
    sortKey,
    sortDir,
  ])

  const canCreate = currentUser.role === 'expert' || currentUser.role === 'admin'

  const activeCount = opportunities.filter(o => o.status === 'active').length
  const inDeliveryCount = opportunities.filter(o => o.status === 'in_delivery').length
  const pendingCount = opportunities.filter(o => o.status === 'pending_closure_approval').length
  const closedThisMonth = opportunities.filter(o => {
    if (o.status !== 'closed' || !o.dateClosedImplemented) return false
    const now = new Date()
    const date = new Date(o.dateClosedImplemented)
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth()
  }).length

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Opportunity Register</h1>
          <p className="page-subtitle">
            {activeCount + inDeliveryCount} active/in-delivery opportunities
          </p>
        </div>
        <div className="page-header-actions">
          {canCreate && (
            <Button
              onClick={() => {
                setEditingOpportunityId(undefined)
                setFormOpen(true)
              }}
            >
              <Plus className="icon-sm" /> New Opportunity
            </Button>
          )}
        </div>
      </div>

      <div className="opportunity-summary-strip">
        <div className="opportunity-summary-chip">
          <span className="opportunity-summary-label">Total Active</span>
          <span className="opportunity-summary-value">{activeCount}</span>
        </div>
        <div className="opportunity-summary-chip">
          <span className="opportunity-summary-label">In Delivery</span>
          <span className="opportunity-summary-value">{inDeliveryCount}</span>
        </div>
        <div className={`opportunity-summary-chip${pendingCount > 0 ? ' opportunity-summary-chip-warning' : ''}`}>
          <span className="opportunity-summary-label">Pending Approval</span>
          <span className="opportunity-summary-value">{pendingCount}</span>
        </div>
        <div className="opportunity-summary-chip">
          <span className="opportunity-summary-label">Closed (This Month)</span>
          <span className="opportunity-summary-value">{closedThisMonth}</span>
        </div>
      </div>

      <div className="data-card">
        <div className="filter-bar">
          <Input
            className="filter-search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search ref, description, process…"
          />

          <Select value={statusFilter} onValueChange={value => setStatusFilter(value as 'all' | OpportunityStatus)}>
            <SelectTrigger className="filter-select-wide">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All (exc. Archived)</SelectItem>
              {(Object.keys(OPPORTUNITY_STATUS_LABELS) as OpportunityStatus[]).map(status => (
                <SelectItem key={status} value={status}>
                  {OPPORTUNITY_STATUS_LABELS[status]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={categoryFilter} onValueChange={value => setCategoryFilter(value as 'all' | OpportunityCategory)}>
            <SelectTrigger className="filter-select-medium">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {(Object.keys(OPPORTUNITY_CATEGORY_LABELS) as OpportunityCategory[]).map(category => (
                <SelectItem key={category} value={category}>
                  {OPPORTUNITY_CATEGORY_LABELS[category]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={ownerFilter} onValueChange={value => setOwnerFilter(value)}>
            <SelectTrigger className="filter-select-wide">
              <SelectValue placeholder="All Owners" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Owners</SelectItem>
              {owners.map(owner => (
                <SelectItem key={owner.id} value={owner.id}>{owner.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="data-card-content">
          {filtered.length === 0 ? (
            <div className="empty-state">
              <AlertCircle className="empty-state-icon icon-lg" />
              <p className="empty-state-text">No opportunities match the current filters.</p>
            </div>
          ) : (
            <div className="opportunity-table-wrap">
              <Table className="dense-table opportunity-register-table">
                <TableHeader>
                  <TableRow>
                    <TableHead className="opportunity-col-id">Opp ID</TableHead>
                    <TableHead className="opportunity-col-description">Description</TableHead>
                    <TableHead className="opportunity-col-process">Process / Function</TableHead>
                    <TableHead className="opportunity-col-score-small">F</TableHead>
                    <TableHead className="opportunity-col-score-small">B</TableHead>
                    <TableHead className="sortable-col opportunity-col-score">
                      <Button variant="ghost" size="sm" className="table-sort-btn" onClick={() => toggleSort('score')}>
                        Score <SortIcon col="score" sortKey={sortKey} sortDir={sortDir} />
                      </Button>
                    </TableHead>
                    <TableHead className="sortable-col opportunity-col-category">
                      <Button variant="ghost" size="sm" className="table-sort-btn" onClick={() => toggleSort('category')}>
                        Category <SortIcon col="category" sortKey={sortKey} sortDir={sortDir} />
                      </Button>
                    </TableHead>
                    <TableHead className="opportunity-col-owner">Owner</TableHead>
                    <TableHead className="sortable-col opportunity-col-date">
                      <Button variant="ghost" size="sm" className="table-sort-btn" onClick={() => toggleSort('targetDue')}>
                        Target Due <SortIcon col="targetDue" sortKey={sortKey} sortDir={sortDir} />
                      </Button>
                    </TableHead>
                    <TableHead className="sortable-col opportunity-col-status">
                      <Button variant="ghost" size="sm" className="table-sort-btn" onClick={() => toggleSort('status')}>
                        Status <SortIcon col="status" sortKey={sortKey} sortDir={sortDir} />
                      </Button>
                    </TableHead>
                    <TableHead className="table-actions-header opportunity-col-actions">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TooltipProvider>
                    {filtered.map(opp => {
                      const owner = allUsers.find(u => u.id === opp.ownerId)
                      const targetOverdue = isTargetOverdue(opp.targetDueDate, opp.status)
                      return (
                        <TableRow
                          key={opp.id}
                          className="table-row-clickable"
                          tabIndex={0}
                          onClick={() => navigate({ page: 'opportunity-detail', opportunityId: opp.id })}
                          onKeyDown={event => onRowKeyNavigate(event, () => navigate({ page: 'opportunity-detail', opportunityId: opp.id }))}
                        >
                          <TableCell className="opportunity-col-id">
                            <span className="ref-cell">{opp.referenceNo}</span>
                          </TableCell>
                          <TableCell className="opportunity-description-cell opportunity-col-description">
                            <span className="cell-truncate" title={opp.description}>{opp.description}</span>
                          </TableCell>
                          <TableCell className="opportunity-col-process">
                            <span className="cell-truncate" title={opp.processFunction}>{opp.processFunction}</span>
                          </TableCell>
                          <TableCell className="opportunity-col-score-small">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="opportunity-score-pill">{opp.feasibility}</span>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{FEASIBILITY_LABELS[opp.feasibility]}</p>
                              </TooltipContent>
                            </Tooltip>
                          </TableCell>
                          <TableCell className="opportunity-col-score-small">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="opportunity-score-pill">{opp.benefit}</span>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{BENEFIT_LABELS[opp.benefit]}</p>
                              </TooltipContent>
                            </Tooltip>
                          </TableCell>
                          <TableCell className="opportunity-col-score"><span className="opportunity-total-score">{opp.score}</span></TableCell>
                          <TableCell className="opportunity-col-category"><CategoryBadge category={opp.category} /></TableCell>
                          <TableCell className="opportunity-col-owner">
                            <span className="cell-truncate" title={owner?.name ?? '—'}>
                              {owner?.name ?? '—'}
                            </span>
                          </TableCell>
                          <TableCell className={`opportunity-col-date${targetOverdue ? ' overdue-date' : ''}`}>{formatDate(opp.targetDueDate)}</TableCell>
                          <TableCell className="opportunity-col-status"><OpportunityStatusBadge status={opp.status} /></TableCell>
                          <TableCell className="table-actions-cell opportunity-col-actions" onClick={event => event.stopPropagation()}>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="table-action-btn"
                                  aria-label="Row actions"
                                >
                                  <MoreHorizontal className="icon-xs" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => navigate({ page: 'opportunity-detail', opportunityId: opp.id })}
                                >
                                  View
                                </DropdownMenuItem>
                                {canCreate && (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setEditingOpportunityId(opp.id)
                                        setFormOpen(true)
                                      }}
                                    >
                                      Edit
                                    </DropdownMenuItem>
                                  </>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TooltipProvider>
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </div>

      <OpportunityFormSheet
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditingOpportunityId(undefined)
        }}
        oppId={editingOpportunityId}
      />
    </div>
  )
}
