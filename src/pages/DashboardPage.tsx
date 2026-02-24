import {
  Shield, AlertTriangle, Clock, CalendarX, Calendar,
  CheckCircle2, TrendingUp, ChevronRight,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useApp } from '@/context/AppContext'
import { RatingBadge, RATING_COLORS } from '@/components/shared/RatingBadge'
import { StatusBadge } from '@/components/shared/StatusBadge'
import {
  RISK_MATRIX, RATING_LABEL_ORDER, RATING_LABEL_DISPLAY,
  LIKELIHOOD_LABELS, IMPACT_LABELS, RATING_LABEL_RANK,
  type LikelihoodScore, type ImpactScore,
} from '@/types'

// ── Helpers ───────────────────────────────────────────────────────────────────

function daysAgo(dateStr: string): number {
  return Math.floor((Date.now() - new Date(dateStr).getTime()) / 86_400_000)
}

function isOverdue(dateStr: string): boolean {
  return new Date(dateStr) < new Date()
}

function truncate(str: string, n: number): string {
  return str.length <= n ? str : str.slice(0, n) + '…'
}

// ── KPI Card ─────────────────────────────────────────────────────────────────

type KpiState = 'neutral' | 'warning' | 'critical'

const STATE_ICON_COLOR: Record<KpiState, string> = {
  neutral:  'var(--text-caption)',
  warning:  'var(--brand-warning)',
  critical: 'var(--brand-critical)',
}

const STATE_VALUE_COLOR: Record<KpiState, string> = {
  neutral:  'var(--text-heading)',
  warning:  'var(--brand-warning)',
  critical: 'var(--brand-critical)',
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
  return (
    <Card className="kpi-card" style={{ cursor: onClick ? 'pointer' : 'default' }} onClick={onClick}>
      <div className="kpi-card-header">
        <p className="kpi-card-title">{title}</p>
        <span style={{ color: STATE_ICON_COLOR[state] }}>{icon}</span>
      </div>
      <p className="kpi-card-value" style={{ color: STATE_VALUE_COLOR[state] }}>{value}</p>
      <p className="kpi-card-change">{description}</p>
    </Card>
  )
}

// ── Heatmap ───────────────────────────────────────────────────────────────────

function RiskHeatmap() {
  const { risks, navigate } = useApp()

  // Build cell counts for active + monitoring risks
  const counts: Partial<Record<LikelihoodScore, Partial<Record<ImpactScore, number>>>> = {}
  for (const risk of risks) {
    if (risk.status !== 'active' && risk.status !== 'monitoring') continue
    const l = risk.inherent.likelihood
    const i = risk.inherent.overallImpact
    if (!counts[l]) counts[l] = {}
    counts[l]![i] = (counts[l]![i] ?? 0) + 1
  }

  const likelihoods = [5, 4, 3, 2, 1] as LikelihoodScore[]
  const impacts     = [1, 2, 3, 4, 5] as ImpactScore[]

  return (
    <Card>
      <CardHeader className="data-card-header">
        <CardTitle className="data-card-title">Risk Heatmap</CardTitle>
        <span style={{ fontSize: '0.8125rem', color: 'var(--text-caption)' }}>
          Active &amp; Monitoring risks
        </span>
      </CardHeader>
      <CardContent className="heatmap-wrapper">
        <div className="heatmap-body">
          {/* Y-axis labels */}
          <div className="heatmap-y-labels">
            {likelihoods.map(l => (
              <div key={l} className="heatmap-y-label">
                {LIKELIHOOD_LABELS[l]}
              </div>
            ))}
          </div>

          {/* Grid + X labels */}
          <div className="heatmap-main">
            {likelihoods.map(l => (
              <div key={l} className="heatmap-row">
                {impacts.map(i => {
                  const label = RISK_MATRIX[l][i]
                  const count = counts[l]?.[i] ?? 0
                  const { bg, color } = RATING_COLORS[label]
                  return (
                    <div
                      key={i}
                      className="heatmap-cell"
                      style={{ background: bg, color }}
                      onClick={() => navigate({ page: 'register' })}
                      title={`${RATING_LABEL_DISPLAY[label]} — L${l} × I${i}`}
                    >
                      {count > 0 ? count : '–'}
                    </div>
                  )
                })}
              </div>
            ))}

            {/* X-axis labels */}
            <div className="heatmap-x-labels">
              {impacts.map(i => (
                <div key={i} className="heatmap-x-label">{IMPACT_LABELS[i]}</div>
              ))}
            </div>
          </div>
        </div>

        {/* Axis legend */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'var(--space-md)', paddingLeft: '100px' }}>
          <span className="heatmap-axis-tag">Impact →</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', position: 'absolute', left: 'var(--space-lg)', top: '50%', transform: 'translateY(-50%) rotate(-90deg)', transformOrigin: 'center' }}>
        </div>
      </CardContent>
    </Card>
  )
}

// ── Rating Distribution ───────────────────────────────────────────────────────

function RatingDistribution() {
  const { stats } = useApp()
  const maxCount = Math.max(1, ...RATING_LABEL_ORDER.map(l => stats.byRating[l] ?? 0))

  return (
    <Card>
      <CardHeader className="data-card-header">
        <CardTitle className="data-card-title">By Rating</CardTitle>
      </CardHeader>
      <CardContent style={{ padding: 'var(--space-md) var(--space-lg)' }}>
        {RATING_LABEL_ORDER.map(label => {
          const count = stats.byRating[label] ?? 0
          const pct   = (count / maxCount) * 100
          const { bg } = RATING_COLORS[label]
          return (
            <div key={label} className="dist-row">
              <span className="dist-label">{RATING_LABEL_DISPLAY[label]}</span>
              <div className="dist-bar-track">
                <div
                  className="dist-bar-fill"
                  style={{ width: `${pct}%`, background: bg }}
                />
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
        <CardTitle className="data-card-title">Approval Queue</CardTitle>
        {pending.length > 0 && (
          <span className="badge badge-warning">{pending.length}</span>
        )}
      </CardHeader>
      <CardContent style={{ padding: '0 var(--space-lg) var(--space-md)' }}>
        {pending.length === 0 ? (
          <div className="empty-state" style={{ padding: 'var(--space-lg) 0' }}>
            <CheckCircle2 className="empty-state-icon" style={{ width: 32, height: 32, color: 'var(--brand-success)' }} />
            <p className="empty-state-text">No pending approvals</p>
          </div>
        ) : (
          pending.map(risk => {
            const pendingDecision = [...risk.approvalDecisions]
              .reverse()
              .find(d => !d.decidedDate)
            const daysPending = pendingDecision
              ? daysAgo(pendingDecision.requestedDate)
              : 0
            const type = risk.status === 'pending_publish_approval' ? 'Publish' : 'Closure'

            return (
              <div
                key={risk.id}
                className="queue-item"
                onClick={() => navigate({ page: 'approvals' })}
              >
                <span className="queue-ref">{risk.referenceNo}</span>
                <span className="queue-title">{truncate(risk.title, 40)}</span>
                <span className={`badge ${type === 'Publish' ? 'badge-primary' : 'badge-warning'}`} style={{ flexShrink: 0 }}>
                  {type}
                </span>
                <span className="queue-days">{daysPending}d</span>
                <ChevronRight style={{ width: 14, height: 14, color: 'var(--text-caption)', flexShrink: 0 }} />
              </div>
            )
          })
        )}
      </CardContent>
    </Card>
  )
}

// ── Top Risks Table ───────────────────────────────────────────────────────────

function TopRisksTable() {
  const { risks, navigate, allUsers } = useApp()

  const topRisks = risks
    .filter(r => r.status === 'active' || r.status === 'monitoring' || r.status === 'pending_closure_approval')
    .sort((a, b) => {
      const rDiff = RATING_LABEL_RANK[b.inherent.label] - RATING_LABEL_RANK[a.inherent.label]
      if (rDiff !== 0) return rDiff
      return new Date(a.nextReviewDate).getTime() - new Date(b.nextReviewDate).getTime()
    })
    .slice(0, 8)

  function ownerName(id: string) {
    return allUsers.find(u => u.id === id)?.name ?? '—'
  }

  return (
    <Card>
      <CardHeader className="data-card-header">
        <CardTitle className="data-card-title">Top Risks</CardTitle>
        <span style={{ fontSize: '0.8125rem', color: 'var(--text-caption)' }}>
          By severity
        </span>
      </CardHeader>
      <CardContent className="data-card-content">
        <table className="dense-table">
          <thead>
            <tr>
              <th style={{ padding: '0.5rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-caption)', borderBottom: 'var(--border-subtle)' }}>Ref</th>
              <th style={{ padding: '0.5rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-caption)', borderBottom: 'var(--border-subtle)' }}>Title</th>
              <th style={{ padding: '0.5rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-caption)', borderBottom: 'var(--border-subtle)' }}>Rating</th>
              <th style={{ padding: '0.5rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-caption)', borderBottom: 'var(--border-subtle)' }}>Status</th>
              <th style={{ padding: '0.5rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-caption)', borderBottom: 'var(--border-subtle)' }}>Owner</th>
              <th style={{ padding: '0.5rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-caption)', borderBottom: 'var(--border-subtle)' }}>Next Review</th>
            </tr>
          </thead>
          <tbody>
            {topRisks.map(risk => {
              const overdue = isOverdue(risk.nextReviewDate)
              return (
                <tr
                  key={risk.id}
                  style={{ cursor: 'pointer', borderBottom: 'var(--border-subtle)' }}
                  onClick={() => navigate({ page: 'register-detail', riskId: risk.id })}
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-subtle)')}
                  onMouseLeave={e => (e.currentTarget.style.background = '')}
                >
                  <td style={{ padding: '0.625rem 1rem' }}>
                    <span className="ref-number">{risk.referenceNo}</span>
                  </td>
                  <td style={{ padding: '0.625rem 1rem', maxWidth: 280 }}>
                    <span style={{ fontSize: '0.875rem', color: 'var(--text-body)' }}>
                      {truncate(risk.title, 48)}
                    </span>
                  </td>
                  <td style={{ padding: '0.625rem 1rem' }}>
                    <RatingBadge label={risk.inherent.label} />
                  </td>
                  <td style={{ padding: '0.625rem 1rem' }}>
                    <StatusBadge status={risk.status} />
                  </td>
                  <td style={{ padding: '0.625rem 1rem', fontSize: '0.875rem', color: 'var(--text-body)' }}>
                    {ownerName(risk.ownerId)}
                  </td>
                  <td style={{ padding: '0.625rem 1rem' }}>
                    {overdue ? (
                      <span className="badge badge-critical" style={{ fontSize: '0.75rem' }}>
                        {new Date(risk.nextReviewDate).toLocaleDateString('en-GB')} — Overdue
                      </span>
                    ) : (
                      <span style={{ fontSize: '0.875rem', color: 'var(--text-caption)' }}>
                        {new Date(risk.nextReviewDate).toLocaleDateString('en-GB')}
                      </span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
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
    <div>
      {/* Page header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Risk portfolio overview — {today}</p>
        </div>
      </div>

      {/* KPI grid */}
      <div className="kpi-grid">
        <KpiCard
          title="Active Risks"
          value={stats.totalActive}
          description="risks in the active register"
          icon={<Shield style={{ width: 18, height: 18 }} />}
          state="neutral"
          onClick={() => navigate({ page: 'register' })}
        />
        <KpiCard
          title="Overdue Actions"
          value={stats.overdueActions}
          description={stats.overdueActions > 0 ? 'actions past due date' : 'all actions on track'}
          icon={<AlertTriangle style={{ width: 18, height: 18 }} />}
          state={stats.overdueActions > 0 ? 'critical' : 'neutral'}
        />
        <KpiCard
          title="Pending Approvals"
          value={totalApprovals}
          description={totalApprovals > 0 ? 'decisions awaiting approval' : 'no pending decisions'}
          icon={<Clock style={{ width: 18, height: 18 }} />}
          state={totalApprovals > 0 ? 'warning' : 'neutral'}
          onClick={totalApprovals > 0 ? () => navigate({ page: 'approvals' }) : undefined}
        />
        <KpiCard
          title="Reviews Overdue"
          value={stats.reviewsOverdue}
          description={stats.reviewsOverdue > 0 ? 'risks past review date' : 'no overdue reviews'}
          icon={<CalendarX style={{ width: 18, height: 18 }} />}
          state={stats.reviewsOverdue > 0 ? 'critical' : 'neutral'}
        />
        <KpiCard
          title="Reviews Due (7d)"
          value={stats.reviewsDueSoon}
          description="risks due for review this week"
          icon={<Calendar style={{ width: 18, height: 18 }} />}
          state={stats.reviewsDueSoon > 0 ? 'warning' : 'neutral'}
        />
        <KpiCard
          title="Total Published"
          value={stats.totalPublished}
          description="risks on the live register"
          icon={<TrendingUp style={{ width: 18, height: 18 }} />}
          state="neutral"
          onClick={() => navigate({ page: 'register' })}
        />
      </div>

      {/* Heatmap */}
      <div style={{ marginBottom: 'var(--space-lg)' }}>
        <RiskHeatmap />
      </div>

      {/* Bottom two-column grid */}
      <div className="dashboard-grid">
        {/* Left: Top risks */}
        <TopRisksTable />

        {/* Right: Distribution + Queue */}
        <div className="dashboard-right-col">
          <RatingDistribution />
          <ApprovalQueue />
        </div>
      </div>
    </div>
  )
}
