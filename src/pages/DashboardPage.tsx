import { useState } from 'react'
import {
  Shield, AlertTriangle, Clock, CalendarX, Calendar,
  CheckCircle2, TrendingUp, ChevronRight, MoreHorizontal,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog'
import { useApp } from '@/context/AppContext'
import { RatingBadge } from '@/components/shared/RatingBadge'
import { StatusBadge } from '@/components/shared/StatusBadge'
import {
  RISK_MATRIX, RATING_LABEL_ORDER, RATING_LABEL_DISPLAY,
  LIKELIHOOD_LABELS, IMPACT_LABELS, RATING_LABEL_RANK,
  CATEGORY_LABELS, STATUS_LABELS,
  type LikelihoodScore, type ImpactScore, type RatingLabel, type Risk,
} from '@/types'

// ── Helpers ───────────────────────────────────────────────────────────────────

function daysAgo(dateStr: string): number {
  return Math.floor((Date.now() - new Date(dateStr).getTime()) / 86_400_000)
}

// ── KPI Card ─────────────────────────────────────────────────────────────────

type KpiState = 'neutral' | 'warning' | 'critical'

const STATE_ICON_CLASS: Record<KpiState, string> = {
  neutral: 'kpi-state-icon-neutral',
  warning: 'kpi-state-icon-warning',
  critical: 'kpi-state-icon-critical',
}

const STATE_VALUE_CLASS: Record<KpiState, string> = {
  neutral: 'kpi-state-value-neutral',
  warning: 'kpi-state-value-warning',
  critical: 'kpi-state-value-critical',
}

const STATE_PILL_CLASS: Record<KpiState, string> = {
  neutral: 'badge-success',
  warning: 'badge-warning',
  critical: 'badge-critical',
}

const STATE_LABEL: Record<KpiState, string> = {
  neutral: 'Healthy',
  warning: 'Attention',
  critical: 'Urgent',
}

const HEATMAP_RATING_CLASS: Record<RatingLabel, string> = {
  very_low: 'heatmap-rating-very-low',
  low: 'heatmap-rating-low',
  medium: 'heatmap-rating-medium',
  high: 'heatmap-rating-high',
  very_high: 'heatmap-rating-very-high',
  extreme: 'heatmap-rating-extreme',
}

const DIST_FILL_CLASS: Record<RatingLabel, string> = {
  very_low: 'dist-bar-fill-very-low',
  low: 'dist-bar-fill-low',
  medium: 'dist-bar-fill-medium',
  high: 'dist-bar-fill-high',
  very_high: 'dist-bar-fill-very-high',
  extreme: 'dist-bar-fill-extreme',
}

interface KpiCardProps {
  title: string
  value: number
  description: string
  icon: React.ReactNode
  state: KpiState
  onClick?: () => void
}

function KpiCard({ title, value, description, icon, state, onClick }: KpiCardProps) {
  const content = (
    <div className="kpi-card-content">
      <div className="kpi-card-top">
        <div className="kpi-card-title-group">
          <p className="kpi-card-title">{title}</p>
          <p className="kpi-card-change">{description}</p>
        </div>
        <span className={STATE_ICON_CLASS[state]}>{icon}</span>
      </div>
      <div className="kpi-card-metric-row">
        <p className={`kpi-card-value ${STATE_VALUE_CLASS[state]}`}>{value}</p>
        <span className={`badge kpi-state-pill ${STATE_PILL_CLASS[state]}`}>{STATE_LABEL[state]}</span>
      </div>
    </div>
  )

  return (
    <Card className={`kpi-card kpi-card-state-${state}`}>
      {onClick ? (
        <Button variant="ghost" className="kpi-card-action" onClick={onClick} aria-label={`Open ${title}`}>
          {content}
        </Button>
      ) : (
        <div className="kpi-card-static">{content}</div>
      )}
    </Card>
  )
}

// ── Heatmap ───────────────────────────────────────────────────────────────────

function RiskHeatmap() {
  const { risks, navigate } = useApp()
  const [selectedCell, setSelectedCell] = useState<{ l: LikelihoodScore; i: ImpactScore } | null>(null)

  // Build per-cell risk arrays for active + monitoring risks
  const cellRisks: Partial<Record<LikelihoodScore, Partial<Record<ImpactScore, Risk[]>>>> = {}
  for (const risk of risks) {
    if (risk.status !== 'active' && risk.status !== 'monitoring') continue
    const l = risk.inherent.likelihood
    const i = risk.inherent.overallImpact
    if (!cellRisks[l]) cellRisks[l] = {}
    if (!cellRisks[l]![i]) cellRisks[l]![i] = []
    cellRisks[l]![i]!.push(risk)
  }

  const likelihoods = [5, 4, 3, 2, 1] as LikelihoodScore[]
  const impacts = [1, 2, 3, 4, 5] as ImpactScore[]

  const dialogRisks = selectedCell ? (cellRisks[selectedCell.l]?.[selectedCell.i] ?? []) : []
  const dialogLabel = selectedCell ? RISK_MATRIX[selectedCell.l][selectedCell.i] : null

  return (
    <>
      <Card>
        <CardHeader className="data-card-header">
          <CardTitle className="data-card-title">Risk Heatmap</CardTitle>
          <span className="card-subtitle">Active &amp; Monitoring risks</span>
        </CardHeader>
        <CardContent className="heatmap-wrapper">
          <div className="heatmap-body">
            <div className="heatmap-y-labels">
              {likelihoods.map(l => (
                <div key={l} className="heatmap-y-label">
                  {LIKELIHOOD_LABELS[l]}
                </div>
              ))}
            </div>

            <div className="heatmap-main">
              {likelihoods.map(l => (
                <div key={l} className="heatmap-row">
                  {impacts.map(i => {
                    const label = RISK_MATRIX[l][i]
                    const count = cellRisks[l]?.[i]?.length ?? 0
                    return (
                      <Button
                        key={i}
                        type="button"
                        variant="ghost"
                        className={`heatmap-cell ${HEATMAP_RATING_CLASS[label]}${count === 0 ? ' heatmap-cell-empty' : ''}`}
                        onClick={() => count > 0 && setSelectedCell({ l, i })}
                        aria-label={`${RATING_LABEL_DISPLAY[label]} — likelihood ${LIKELIHOOD_LABELS[l]}, impact ${IMPACT_LABELS[i]}${count > 0 ? `, ${count} risk${count !== 1 ? 's' : ''}` : ''}`}
                        aria-disabled={count === 0}
                      >
                        {count > 0 ? count : '–'}
                      </Button>
                    )
                  })}
                </div>
              ))}

              <div className="heatmap-x-labels">
                {impacts.map(i => (
                  <div key={i} className="heatmap-x-label">{IMPACT_LABELS[i]}</div>
                ))}
              </div>
            </div>
          </div>

          <div className="heatmap-axis-row">
            <span className="heatmap-axis-tag">Impact →</span>
          </div>
        </CardContent>
      </Card>

      <Dialog open={selectedCell !== null} onOpenChange={open => { if (!open) setSelectedCell(null) }}>
        <DialogContent className="heatmap-dialog">
          <DialogHeader>
            <DialogTitle>
              {dialogLabel ? RATING_LABEL_DISPLAY[dialogLabel] : ''} Risks
            </DialogTitle>
            {selectedCell && (
              <DialogDescription className="heatmap-dialog-subtitle">
                Likelihood: {LIKELIHOOD_LABELS[selectedCell.l]} · Impact: {IMPACT_LABELS[selectedCell.i]}
              </DialogDescription>
            )}
          </DialogHeader>
          <div className="heatmap-dialog-list">
            {dialogRisks.map(risk => (
              <Button
                key={risk.id}
                variant="ghost"
                className="heatmap-dialog-item"
                onClick={() => {
                  navigate({ page: 'register-detail', riskId: risk.id })
                  setSelectedCell(null)
                }}
              >
                <span className="heatmap-dialog-item-ref">{risk.referenceNo}</span>
                <span className="heatmap-dialog-item-title" title={risk.title}>{risk.title}</span>
                <div className="heatmap-dialog-item-badges">
                  <RatingBadge label={risk.inherent.label} score={risk.inherent.score} />
                  <StatusBadge status={risk.status} />
                </div>
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

// ── Rating Distribution ───────────────────────────────────────────────────────

function RatingDistribution() {
  const { stats } = useApp()
  const maxCount = Math.max(1, ...RATING_LABEL_ORDER.map(l => stats.byRating[l] ?? 0))
  const segmentCount = 20

  return (
    <Card>
      <CardHeader className="data-card-header">
        <CardTitle className="data-card-title">By Rating</CardTitle>
      </CardHeader>
      <CardContent className="rating-dist-content">
        {RATING_LABEL_ORDER.map(label => {
          const count = stats.byRating[label] ?? 0
          const filledSegments = Math.round((count / maxCount) * segmentCount)
          return (
            <div key={label} className="dist-row">
              <span className="dist-label">{RATING_LABEL_DISPLAY[label]}</span>
              <div className="dist-segments">
                {Array.from({ length: segmentCount }, (_, index) => (
                  <span
                    key={`${label}-seg-${index}`}
                    className={`dist-segment${index < filledSegments ? ` dist-segment-filled ${DIST_FILL_CLASS[label]}` : ''}`}
                  />
                ))}
              </div>
              <span className="dist-count">{count}</span>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}

// ── Approval Queue ────────────────────────────────────────────────────────────

function ApprovalQueue() {
  const { risks, navigate } = useApp()

  const pending = risks.filter(
    r => r.status === 'pending_publish_approval' || r.status === 'pending_closure_approval',
  )

  return (
    <Card>
      <CardHeader className="data-card-header">
        <div>
          <CardTitle className="data-card-title">Approval Queue</CardTitle>
          <p className="card-subtitle">Pending publish and closure decisions</p>
        </div>
        {pending.length > 0 && (
          <span className="badge badge-warning">{pending.length}</span>
        )}
      </CardHeader>
      <CardContent className="approval-queue-content">
        {pending.length === 0 ? (
          <div className="empty-state empty-state-compact">
            <CheckCircle2 className="empty-state-icon empty-state-success" />
            <p className="empty-state-text">No pending approvals</p>
          </div>
        ) : (
          <div className="queue-list">
            {pending.map(risk => {
              const pendingDecision = [...risk.approvalDecisions]
                .reverse()
                .find(d => !d.decidedDate)
              const daysPending = pendingDecision
                ? daysAgo(pendingDecision.requestedDate)
                : 0
              const type = risk.status === 'pending_publish_approval' ? 'Publish' : 'Closure'

              return (
                <Button
                  key={risk.id}
                  type="button"
                  variant="ghost"
                  className="queue-item"
                  onClick={() => navigate({ page: 'approvals' })}
                  aria-label={`Open approvals for ${risk.referenceNo}`}
                >
                  <div className="queue-item-main">
                    <div className="queue-item-meta">
                      <div className="queue-item-id-group">
                        <span className="queue-ref">{risk.referenceNo}</span>
                        <span className={`badge ${type === 'Publish' ? 'badge-primary' : 'badge-warning'} queue-type-badge`}>
                          {type}
                        </span>
                      </div>
                      <span className="queue-days">{daysPending}d waiting</span>
                    </div>
                    <span className="queue-title" title={risk.title}>{risk.title}</span>
                  </div>
                  <ChevronRight className="queue-chevron" />
                </Button>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ── Top Risks ─────────────────────────────────────────────────────────────────

function TopRisks() {
  const { risks, navigate } = useApp()

  const todayStr = new Date().toISOString().split('T')[0]

  const topRisks = [...risks]
    .filter(r =>
      r.status === 'active' ||
      r.status === 'monitoring' ||
      r.status === 'pending_publish_approval' ||
      r.status === 'pending_closure_approval',
    )
    .sort((a, b) => {
      const rankDiff = RATING_LABEL_RANK[b.inherent.label] - RATING_LABEL_RANK[a.inherent.label]
      if (rankDiff !== 0) return rankDiff
      const overdueA = a.actions.filter(ac => ac.status !== 'completed' && ac.status !== 'verified' && ac.dueDate < todayStr).length
      const overdueB = b.actions.filter(ac => ac.status !== 'completed' && ac.status !== 'verified' && ac.dueDate < todayStr).length
      return overdueB - overdueA
    })
    .slice(0, 8)

  function formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
  }

  return (
    <Card>
      <CardHeader className="data-card-header">
        <div>
          <CardTitle className="data-card-title">Top Risks</CardTitle>
          <p className="card-subtitle">Highest-rated active &amp; monitoring risks</p>
        </div>
      </CardHeader>
      <CardContent className="top-risks-content">
        {topRisks.length === 0 ? (
          <div className="empty-state empty-state-compact">
            <CheckCircle2 className="empty-state-icon empty-state-success" />
            <p className="empty-state-text">No active risks</p>
          </div>
        ) : (
          <Table className="dense-table">
            <TableHeader>
              <TableRow>
                <TableHead>Ref</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Next Review</TableHead>
                <TableHead className="table-actions-header">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topRisks.map(risk => (
                <TableRow key={risk.id}>
                  <TableCell><span className="ref-cell">{risk.referenceNo}</span></TableCell>
                  <TableCell><span className="cell-truncate" title={risk.title}>{risk.title}</span></TableCell>
                  <TableCell><span className="top-risk-category">{CATEGORY_LABELS[risk.category]}</span></TableCell>
                  <TableCell><RatingBadge label={risk.inherent.label} score={risk.inherent.score} /></TableCell>
                  <TableCell><span className="top-risk-status">{STATUS_LABELS[risk.status]}</span></TableCell>
                  <TableCell><span className="top-risk-date">{formatDate(risk.nextReviewDate)}</span></TableCell>
                  <TableCell className="table-actions-cell">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="table-action-btn" aria-label="Row actions">
                          <MoreHorizontal className="icon-xs" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => navigate({ page: 'register-detail', riskId: risk.id })}>
                          View
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export function DashboardPage() {
  const { stats, navigate } = useApp()

  const totalApprovals =
    stats.pendingPublishApprovals +
    stats.pendingClosureApprovals +
    stats.pendingOpportunityClosureApprovals

  const today = new Date().toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric',
  })

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Risk portfolio overview — {today}</p>
        </div>
      </div>

      <div className="kpi-grid">
        <KpiCard
          title="Active Risks"
          value={stats.totalActive}
          description="risks in the active register"
          icon={<Shield className="icon-sm" />}
          state="neutral"
          onClick={() => navigate({ page: 'register' })}
        />
        <KpiCard
          title="Overdue Actions"
          value={stats.overdueActions}
          description={stats.overdueActions > 0 ? 'actions past due date' : 'all actions on track'}
          icon={<AlertTriangle className="icon-sm" />}
          state={stats.overdueActions > 0 ? 'critical' : 'neutral'}
        />
        <KpiCard
          title="Pending Approvals"
          value={totalApprovals}
          description={totalApprovals > 0 ? 'decisions awaiting approval' : 'no pending decisions'}
          icon={<Clock className="icon-sm" />}
          state={totalApprovals > 0 ? 'warning' : 'neutral'}
          onClick={totalApprovals > 0 ? () => navigate({ page: 'approvals' }) : undefined}
        />
        <KpiCard
          title="Reviews Overdue"
          value={stats.reviewsOverdue}
          description={stats.reviewsOverdue > 0 ? 'risks past review date' : 'no overdue reviews'}
          icon={<CalendarX className="icon-sm" />}
          state={stats.reviewsOverdue > 0 ? 'critical' : 'neutral'}
        />
        <KpiCard
          title="Reviews Due (7d)"
          value={stats.reviewsDueSoon}
          description="risks due for review this week"
          icon={<Calendar className="icon-sm" />}
          state={stats.reviewsDueSoon > 0 ? 'warning' : 'neutral'}
        />
        <KpiCard
          title="Total Published"
          value={stats.totalPublished}
          description="risks on the live register"
          icon={<TrendingUp className="icon-sm" />}
          state="neutral"
          onClick={() => navigate({ page: 'register' })}
        />
      </div>

      <div className="dashboard-heatmap-section">
        <RiskHeatmap />
      </div>

      <div className="dashboard-lower-grid">
        <TopRisks />
        <div className="dashboard-right-stack">
          <RatingDistribution />
          <ApprovalQueue />
        </div>
      </div>
    </div>
  )
}
