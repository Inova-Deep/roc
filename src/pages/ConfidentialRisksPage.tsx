import { useState, useMemo, type KeyboardEvent } from 'react'
import { AlertCircle, Lock, MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useApp } from '@/context/AppContext'
import { RatingBadge } from '@/components/shared/RatingBadge'
import { StatusBadge } from '@/components/shared/StatusBadge'

const ALLOWED_ROLES = ['expert', 'approver', 'admin'] as const

function formatDate(dateStr?: string): string {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function onRowKeyNavigate(event: KeyboardEvent<HTMLTableRowElement>, go: () => void) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    go()
  }
}

export function ConfidentialRisksPage() {
  const { risks, allUsers, currentUser, navigate } = useApp()

  const [search, setSearch] = useState('')

  const canView = (ALLOWED_ROLES as readonly string[]).includes(currentUser.role)

  const confidentialRisks = useMemo(() => {
    const base = risks.filter(r => r.isConfidential)

    if (!search.trim()) return base

    const q = search.trim().toLowerCase()
    return base.filter(r =>
      r.referenceNo.toLowerCase().includes(q) ||
      r.title.toLowerCase().includes(q) ||
      r.description.toLowerCase().includes(q) ||
      (r.category?.toLowerCase().includes(q) ?? false)
    )
  }, [risks, search])

  if (!canView) {
    return (
      <div className="empty-state empty-state-tall">
        <Lock className="empty-state-icon icon-lg" />
        <p className="empty-state-title">Access Restricted</p>
        <p className="empty-state-text">
          You do not have permission to view confidential risks.
          Contact an Administrator if access is required.
        </p>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Confidential Risks</h1>
          <p className="page-subtitle">
            {confidentialRisks.length} confidential risk{confidentialRisks.length !== 1 ? 's' : ''} — restricted view
          </p>
        </div>
      </div>

      <div className="data-card">
        <div className="filter-bar">
          <Input
            className="filter-search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search ref, title, description…"
          />
        </div>

        <div className="data-card-content">
          {confidentialRisks.length === 0 ? (
            <div className="empty-state">
              <AlertCircle className="empty-state-icon icon-md" />
              <p className="empty-state-text">
                {search.trim()
                  ? 'No confidential risks match the search.'
                  : 'No confidential risks on record.'}
              </p>
            </div>
          ) : (
            <Table className="dense-table">
              <TableHeader>
                <TableRow>
                  <TableHead className="register-col-ref">Ref</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Inherent Rating</TableHead>
                  <TableHead>Residual Rating</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Next Review</TableHead>
                  <TableHead className="table-actions-header">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {confidentialRisks.map(risk => {
                  const owner = allUsers.find(u => u.id === risk.ownerId)
                  return (
                    <TableRow
                      key={risk.id}
                      className="table-row-clickable"
                      tabIndex={0}
                      onClick={() => navigate({ page: 'register-detail', riskId: risk.id })}
                      onKeyDown={event => onRowKeyNavigate(event, () => navigate({ page: 'register-detail', riskId: risk.id }))}
                    >
                      <TableCell>
                        <span className="ref-cell">{risk.referenceNo}</span>
                      </TableCell>
                      <TableCell>
                        <span className="cell-truncate" title={risk.title}>{risk.title}</span>
                      </TableCell>
                      <TableCell>{risk.category ?? '—'}</TableCell>
                      <TableCell>
                        <span className="cell-truncate" title={owner?.name ?? '—'}>
                          {owner?.name ?? '—'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <RatingBadge label={risk.inherent.label} />
                      </TableCell>
                      <TableCell>
                        {risk.residual
                          ? <RatingBadge label={risk.residual.label} />
                          : <span className="text-muted">—</span>
                        }
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={risk.status} />
                      </TableCell>
                      <TableCell>{formatDate(risk.nextReviewDate)}</TableCell>
                      <TableCell className="table-actions-cell" onClick={e => e.stopPropagation()}>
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
                              onClick={() => navigate({ page: 'register-detail', riskId: risk.id })}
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
    </div>
  )
}
