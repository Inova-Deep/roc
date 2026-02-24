import { useState, useMemo, useRef, useCallback } from 'react'
import { Plus, Download, Lock, ArrowUpDown, ArrowUp, ArrowDown, AlertCircle, MoreHorizontal, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useApp } from '@/context/AppContext'
import { RatingBadge } from '@/components/shared/RatingBadge'
import { StatusBadge } from '@/components/shared/StatusBadge'
import {
  CATEGORY_LABELS, STATUS_LABELS, RATING_LABEL_ORDER, RATING_LABEL_RANK,
  type RiskStatus, type RatingLabel, type RiskCategory,
} from '@/types'

// ── Helpers ────────────────────────────────────────────────────────────────────

function formatDate(dateStr: string): string {
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function isOverdue(dateStr: string): boolean {
  return new Date(dateStr) < new Date()
}

type SortKey = 'ref' | 'rating' | 'status' | 'nextReview'
type SortDir = 'asc' | 'desc'

const STATUS_ORDER: Record<RiskStatus, number> = {
  draft: 1,
  pending_publish_approval: 2,
  active: 3,
  monitoring: 4,
  pending_closure_approval: 5,
  closed: 6,
  archived: 7,
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey; sortDir: SortDir }) {
  if (col !== sortKey) return <ArrowUpDown className="icon-xs" style={{ opacity: 0.4 }} />
  return sortDir === 'asc'
    ? <ArrowUp className="icon-xs" />
    : <ArrowDown className="icon-xs" />
}

// ── Main component ─────────────────────────────────────────────────────────────

export function RegisterPage() {
  const { risks, allUsers, currentUser, navigate } = useApp()

  // ── Filters ──────────────────────────────────────────────────────────────────

  const [search, setSearch]             = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | RiskStatus>('all')
  const [ratingFilter, setRatingFilter] = useState<'all' | RatingLabel>('all')
  const [categoryFilter, setCategoryFilter] = useState<'all' | RiskCategory>('all')
  const [siteFilter, setSiteFilter]     = useState<'all' | string>('all')
  const [overdueActions, setOverdueActions]     = useState(false)
  const [reviewsOverdue, setReviewsOverdue]     = useState(false)

  // Debounced search
  const searchRef    = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [debouncedSearch, setDebouncedSearch] = useState('')

  const handleSearch = useCallback((val: string) => {
    setSearch(val)
    if (searchRef.current) clearTimeout(searchRef.current)
    searchRef.current = setTimeout(() => setDebouncedSearch(val), 300)
  }, [])

  // ── Sort ──────────────────────────────────────────────────────────────────────

  const [sortKey, setSortKey] = useState<SortKey>('rating')
  const [sortDir, setSortDir] = useState<SortDir>('desc')

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortKey(key)
      setSortDir('desc')
    }
  }

  // ── Unique sites ──────────────────────────────────────────────────────────────

  const sites = useMemo(() => {
    const s = new Set(risks.map(r => r.site))
    return Array.from(s).sort()
  }, [risks])

  // ── Filtered + sorted risks ───────────────────────────────────────────────────

  const canViewConfidential =
    currentUser.role === 'expert' ||
    currentUser.role === 'approver' ||
    currentUser.role === 'admin'

  const filteredRisks = useMemo(() => {
    let result = risks

    // Confidentiality gate
    if (!canViewConfidential) {
      result = result.filter(r => !r.isConfidential)
    }

    // Status filter: hide draft for Viewer
    if (currentUser.role === 'viewer') {
      result = result.filter(r => r.status !== 'draft')
    }

    if (statusFilter !== 'all') result = result.filter(r => r.status === statusFilter)
    if (ratingFilter !== 'all') result = result.filter(r => r.inherent.label === ratingFilter)
    if (categoryFilter !== 'all') result = result.filter(r => r.category === categoryFilter)
    if (siteFilter !== 'all') result = result.filter(r => r.site === siteFilter)

    if (debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase()
      result = result.filter(r =>
        r.title.toLowerCase().includes(q) ||
        r.referenceNo.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
      )
    }

    if (overdueActions) {
      result = result.filter(r =>
        r.actions.some(a =>
          a.status !== 'completed' && a.status !== 'verified' && isOverdue(a.dueDate)
        )
      )
    }

    if (reviewsOverdue) {
      result = result.filter(r => isOverdue(r.nextReviewDate))
    }

    // Sort
    result = [...result].sort((a, b) => {
      let cmp = 0
      switch (sortKey) {
        case 'ref':
          cmp = a.referenceNo.localeCompare(b.referenceNo)
          break
        case 'rating':
          cmp = RATING_LABEL_RANK[a.inherent.label] - RATING_LABEL_RANK[b.inherent.label]
          break
        case 'status':
          cmp = STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
          break
        case 'nextReview':
          cmp = new Date(a.nextReviewDate).getTime() - new Date(b.nextReviewDate).getTime()
          break
      }
      return sortDir === 'asc' ? cmp : -cmp
    })

    return result
  }, [
    risks, canViewConfidential, currentUser.role,
    statusFilter, ratingFilter, categoryFilter, siteFilter,
    debouncedSearch, overdueActions, reviewsOverdue,
    sortKey, sortDir,
  ])

  // ── Clear filters ─────────────────────────────────────────────────────────────

  function clearFilters() {
    setSearch('')
    setDebouncedSearch('')
    setStatusFilter('all')
    setRatingFilter('all')
    setCategoryFilter('all')
    setSiteFilter('all')
    setOverdueActions(false)
    setReviewsOverdue(false)
  }

  const hasActiveFilters =
    search || statusFilter !== 'all' || ratingFilter !== 'all' ||
    categoryFilter !== 'all' || siteFilter !== 'all' ||
    overdueActions || reviewsOverdue

  // ── Export CSV ────────────────────────────────────────────────────────────────

  function handleExport() {
    const headers = ['Ref', 'Title', 'Category', 'Inherent Rating', 'Status', 'Owner', 'Next Review']
    const rows = filteredRisks.map(r => {
      const owner = allUsers.find(u => u.id === r.ownerId)
      return [
        r.referenceNo,
        `"${r.title.replace(/"/g, '""')}"`,
        CATEGORY_LABELS[r.category],
        r.inherent.label,
        STATUS_LABELS[r.status],
        owner?.name ?? '',
        r.nextReviewDate,
      ].join(',')
    })
    const csv = [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'risk-register.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  // ── Render ────────────────────────────────────────────────────────────────────

  const canCreate = currentUser.role === 'expert' || currentUser.role === 'admin'

  return (
    <div>
      {/* Page header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Risk Register</h1>
          <p className="page-subtitle">
            {filteredRisks.length} risk{filteredRisks.length !== 1 ? 's' : ''} shown
          </p>
        </div>
        <div className="page-header-actions">
          {canCreate && (
            <Button onClick={() => navigate({ page: 'register-detail', riskId: 'new' })}>
              <Plus className="icon-sm" /> New Risk
            </Button>
          )}
          <Button variant="outline" onClick={handleExport} aria-label="Export CSV">
            <Download className="icon-sm" /> Export CSV
          </Button>
        </div>
      </div>

      {/* Filter bar + table card */}
      <div className="data-card">

        {/* Filters */}
        <div className="filter-bar">
          <Input
            className="filter-search"
            placeholder="Search ref, title, description…"
            value={search}
            onChange={e => handleSearch(e.target.value)}
          />

          <Select value={statusFilter} onValueChange={v => setStatusFilter(v as typeof statusFilter)}>
            <SelectTrigger style={{ width: 180 }}>
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {(Object.keys(STATUS_LABELS) as RiskStatus[])
                .filter(s => currentUser.role !== 'viewer' || s !== 'draft')
                .map(s => (
                  <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>
                ))
              }
            </SelectContent>
          </Select>

          <Select value={ratingFilter} onValueChange={v => setRatingFilter(v as typeof ratingFilter)}>
            <SelectTrigger style={{ width: 160 }}>
              <SelectValue placeholder="All Ratings" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Ratings</SelectItem>
              {RATING_LABEL_ORDER.map(l => (
                <SelectItem key={l} value={l}>
                  {l.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={categoryFilter} onValueChange={v => setCategoryFilter(v as typeof categoryFilter)}>
            <SelectTrigger style={{ width: 180 }}>
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {(Object.keys(CATEGORY_LABELS) as RiskCategory[]).map(c => (
                <SelectItem key={c} value={c}>{CATEGORY_LABELS[c]}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={siteFilter} onValueChange={v => setSiteFilter(v)}>
            <SelectTrigger style={{ width: 160 }}>
              <SelectValue placeholder="All Sites" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sites</SelectItem>
              {sites.map(s => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="filter-bar-checkboxes">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.875rem', cursor: 'pointer' }}>
              <Checkbox
                checked={overdueActions}
                onCheckedChange={v => setOverdueActions(Boolean(v))}
              />
              Overdue actions
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.875rem', cursor: 'pointer' }}>
              <Checkbox
                checked={reviewsOverdue}
                onCheckedChange={v => setReviewsOverdue(Boolean(v))}
              />
              Reviews overdue
            </label>
          </div>

          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters} aria-label="Clear all filters">
              <X className="icon-xs" /> Clear
            </Button>
          )}
        </div>

        {/* Table */}
        <div className="data-card-content">
          {filteredRisks.length === 0 ? (
            <div className="empty-state">
              <AlertCircle className="empty-state-icon icon-lg" />
              <p className="empty-state-text">No risks match the current filters.</p>
            </div>
          ) : (
            <Table className="dense-table">
              <TableHeader>
                <TableRow>
                  <TableHead
                    className="sortable-col"
                    onClick={() => toggleSort('ref')}
                    style={{ width: 100 }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      Ref <SortIcon col="ref" sortKey={sortKey} sortDir={sortDir} />
                    </span>
                  </TableHead>
                  <TableHead style={{ width: '30%' }}>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead
                    className="sortable-col"
                    onClick={() => toggleSort('rating')}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      Inherent Rating <SortIcon col="rating" sortKey={sortKey} sortDir={sortDir} />
                    </span>
                  </TableHead>
                  <TableHead
                    className="sortable-col"
                    onClick={() => toggleSort('status')}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      Status <SortIcon col="status" sortKey={sortKey} sortDir={sortDir} />
                    </span>
                  </TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Actions</TableHead>
                  <TableHead
                    className="sortable-col"
                    onClick={() => toggleSort('nextReview')}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      Next Review <SortIcon col="nextReview" sortKey={sortKey} sortDir={sortDir} />
                    </span>
                  </TableHead>
                  <TableHead className="table-actions-header">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRisks.map(risk => {
                  const owner = allUsers.find(u => u.id === risk.ownerId)
                  const overdueActionCount = risk.actions.filter(
                    a => a.status !== 'completed' && a.status !== 'verified' && isOverdue(a.dueDate)
                  ).length
                  const reviewOverdue = isOverdue(risk.nextReviewDate)

                  return (
                    <TableRow
                      key={risk.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => navigate({ page: 'register-detail', riskId: risk.id })}
                    >
                      <TableCell className="ref-cell">{risk.referenceNo}</TableCell>

                      <TableCell>
                        <div className="title-cell-inner">
                          {risk.isConfidential && <Lock className="icon-xs" style={{ color: 'var(--text-caption)', flexShrink: 0 }} />}
                          <span className="title-cell-text">{risk.title}</span>
                        </div>
                      </TableCell>

                      <TableCell style={{ whiteSpace: 'nowrap' }}>
                        {CATEGORY_LABELS[risk.category]}
                      </TableCell>

                      <TableCell>
                        <RatingBadge label={risk.inherent.label} score={risk.inherent.score} />
                      </TableCell>

                      <TableCell>
                        <StatusBadge status={risk.status} />
                      </TableCell>

                      <TableCell>
                        {owner ? (
                          <div className="table-user">
                            <div className="table-avatar">{owner.initials}</div>
                            <span>{owner.name}</span>
                          </div>
                        ) : '—'}
                      </TableCell>

                      <TableCell className="actions-count">
                        {overdueActionCount > 0 ? (
                          <span className="badge badge-critical">{overdueActionCount} overdue</span>
                        ) : (
                          <span style={{ color: 'var(--text-caption)' }}>{risk.actions.length} total</span>
                        )}
                      </TableCell>

                      <TableCell className={reviewOverdue ? 'overdue-date' : ''}>
                        {formatDate(risk.nextReviewDate)}
                      </TableCell>

                      <TableCell className="table-actions-cell" onClick={e => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="table-action-btn" aria-label="Row actions">
                              <MoreHorizontal className="icon-xs" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => navigate({ page: 'register-detail', riskId: risk.id })}
                            >
                              View
                            </DropdownMenuItem>
                            {(currentUser.role === 'expert' || currentUser.role === 'admin') && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => navigate({ page: 'register-detail', riskId: risk.id })}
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
              </TableBody>
            </Table>
          )}
        </div>
      </div>
    </div>
  )
}
