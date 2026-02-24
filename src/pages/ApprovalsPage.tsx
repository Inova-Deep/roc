import { useState, useMemo } from 'react'
import { CheckCircle2, CheckCheck, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useApp } from '@/context/AppContext'
import { RatingBadge } from '@/components/shared/RatingBadge'
import { CategoryBadge } from '@/components/opportunity/CategoryBadge'
import {
  CATEGORY_LABELS,
  type Risk, type Opportunity, type ApprovalDecision, type OpportunityApprovalDecision,
} from '@/types'
import { toast } from 'sonner'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function today(): string {
  return new Date().toISOString().split('T')[0]
}

function newId(): string {
  return `ap-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

function daysAgo(dateStr: string): string {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24))
  if (diff === 0) return 'today'
  if (diff === 1) return '1 day ago'
  return `${diff} days ago`
}

function excerpt(text: string, max = 200): string {
  if (!text) return ''
  if (text.length <= max) return text
  return text.slice(0, max).trimEnd() + '…'
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

// ─── Closure checklist helper ─────────────────────────────────────────────────

function getClosureChecks(risk: Risk) {
  const actionsAllDone = risk.actions.length === 0 || risk.actions.every(a =>
    a.status === 'completed' || a.status === 'verified' ||
    (a.waivedRationale != null && a.waivedRationale.trim() !== '')
  )
  const hasEvidence = risk.actions.some(a => a.evidence.length > 0)
  return {
    residualScored: Boolean(risk.residual),
    actionsAllDone,
    hasEvidence,
    hasClosureNotes: Boolean(risk.closureNotes?.trim()),
  }
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function CheckItem({ pass, label }: { pass: boolean; label: string }) {
  return (
    <div className="closure-check-item">
      {pass
        ? <CheckCheck className={`icon-xs closure-check-pass`} />
        : <XCircle className={`icon-xs closure-check-fail`} />
      }
      <span className={pass ? 'closure-check-pass' : 'closure-check-fail'}>{label}</span>
    </div>
  )
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="empty-state">
      <CheckCircle2 className="empty-state-icon icon-lg" />
      <p className="empty-state-text">{message}</p>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type ApproveTarget =
  | { kind: 'risk-publish'; risk: Risk }
  | { kind: 'risk-closure'; risk: Risk }
  | { kind: 'opp-closure'; opp: Opportunity }

type RejectTarget =
  | { kind: 'risk-publish'; risk: Risk }
  | { kind: 'risk-closure'; risk: Risk }
  | { kind: 'opp-closure'; opp: Opportunity }

export function ApprovalsPage() {
  const { risks, opportunities, updateRisk, updateOpportunity, currentUser, allUsers, navigate } = useApp()

  const isApprover = currentUser.role === 'approver' || currentUser.role === 'admin'

  // Pending lists
  const pendingPublish = useMemo(() => risks.filter(r => r.status === 'pending_publish_approval'), [risks])
  const pendingRiskClosure = useMemo(() => risks.filter(r => r.status === 'pending_closure_approval'), [risks])
  const pendingOppClosure = useMemo(() => opportunities.filter(o => o.status === 'pending_closure_approval'), [opportunities])

  const totalPending = pendingPublish.length + pendingRiskClosure.length + pendingOppClosure.length

  // Modal state
  const [approveTarget, setApproveTarget] = useState<ApproveTarget | null>(null)
  const [approveNotes, setApproveNotes] = useState('')
  const [rejectTarget, setRejectTarget] = useState<RejectTarget | null>(null)
  const [rejectNotes, setRejectNotes] = useState('')

  // ── Decision History ────────────────────────────────────────────────────────

  type HistoryRow = {
    decidedDate: string
    register: 'Risk' | 'Opportunity'
    referenceNo: string
    title: string
    ratingCell: React.ReactNode
    decisionType: string
    decidedByName: string
    decision: 'approved' | 'rejected'
    notes?: string
  }

  const history = useMemo<HistoryRow[]>(() => {
    const rows: HistoryRow[] = []

    for (const risk of risks) {
      for (const d of risk.approvalDecisions) {
        if (!d.decidedDate || !d.decision) continue
        const decidedBy = allUsers.find(u => u.id === d.decidedById)
        rows.push({
          decidedDate: d.decidedDate,
          register: 'Risk',
          referenceNo: risk.referenceNo,
          title: risk.title,
          ratingCell: <RatingBadge label={risk.inherent.label} />,
          decisionType: d.type === 'publish' ? 'Publish' : 'Closure',
          decidedByName: decidedBy?.name ?? '—',
          decision: d.decision,
          notes: d.notes,
        })
      }
    }

    for (const opp of opportunities) {
      for (const d of opp.approvalDecisions) {
        if (!d.decidedDate || !d.decision) continue
        const decidedBy = allUsers.find(u => u.id === d.decidedById)
        rows.push({
          decidedDate: d.decidedDate,
          register: 'Opportunity',
          referenceNo: opp.referenceNo,
          title: excerpt(opp.description, 60),
          ratingCell: <CategoryBadge category={opp.category} score={opp.score} />,
          decisionType: 'Closure',
          decidedByName: decidedBy?.name ?? '—',
          decision: d.decision,
          notes: d.notes,
        })
      }
    }

    return rows.sort((a, b) => b.decidedDate.localeCompare(a.decidedDate))
  }, [risks, opportunities, allUsers])

  // ── Approve action ──────────────────────────────────────────────────────────

  function handleApprove() {
    if (!approveTarget) return
    const notes = approveNotes.trim() || undefined

    if (approveTarget.kind === 'risk-publish') {
      const risk = approveTarget.risk
      const pending = risk.approvalDecisions.find(d => d.type === 'publish' && !d.decidedDate)
      const updatedDecision: ApprovalDecision = pending
        ? { ...pending, decidedById: currentUser.id, decidedDate: today(), decision: 'approved', notes }
        : { id: newId(), type: 'publish', requestedById: currentUser.id, requestedDate: today(), decidedById: currentUser.id, decidedDate: today(), decision: 'approved', notes }
      updateRisk(risk.id, {
        status: 'active',
        approvalDecisions: pending
          ? risk.approvalDecisions.map(d => d.id === pending.id ? updatedDecision : d)
          : [...risk.approvalDecisions, updatedDecision],
      })
      toast.success('Risk published to register.')
    } else if (approveTarget.kind === 'risk-closure') {
      const risk = approveTarget.risk
      const pending = risk.approvalDecisions.find(d => d.type === 'closure' && !d.decidedDate)
      const updatedDecision: ApprovalDecision = pending
        ? { ...pending, decidedById: currentUser.id, decidedDate: today(), decision: 'approved', notes }
        : { id: newId(), type: 'closure', requestedById: currentUser.id, requestedDate: today(), decidedById: currentUser.id, decidedDate: today(), decision: 'approved', notes }
      updateRisk(risk.id, {
        status: 'closed',
        approvalDecisions: pending
          ? risk.approvalDecisions.map(d => d.id === pending.id ? updatedDecision : d)
          : [...risk.approvalDecisions, updatedDecision],
      })
      toast.success('Risk closed.')
    } else if (approveTarget.kind === 'opp-closure') {
      const opp = approveTarget.opp
      const pending = opp.approvalDecisions.find(d => d.type === 'closure' && !d.decidedDate)
      const updatedDecision: OpportunityApprovalDecision = pending
        ? { ...pending, decidedById: currentUser.id, decidedDate: today(), decision: 'approved', notes }
        : { id: newId(), type: 'closure', requestedById: currentUser.id, requestedDate: today(), decidedById: currentUser.id, decidedDate: today(), decision: 'approved', notes }
      updateOpportunity(opp.id, {
        status: 'closed',
        dateClosedImplemented: today(),
        approvalDecisions: pending
          ? opp.approvalDecisions.map(d => d.id === pending.id ? updatedDecision : d)
          : [...opp.approvalDecisions, updatedDecision],
      })
      toast.success('Opportunity closed.')
    }

    setApproveTarget(null)
    setApproveNotes('')
  }

  // ── Reject action ───────────────────────────────────────────────────────────

  function handleReject() {
    if (!rejectTarget) return
    if (!rejectNotes.trim()) { toast.error('Rejection notes are required.'); return }
    const notes = rejectNotes.trim()

    if (rejectTarget.kind === 'risk-publish') {
      const risk = rejectTarget.risk
      const pending = risk.approvalDecisions.find(d => d.type === 'publish' && !d.decidedDate)
      const updatedDecision: ApprovalDecision = pending
        ? { ...pending, decidedById: currentUser.id, decidedDate: today(), decision: 'rejected', notes }
        : { id: newId(), type: 'publish', requestedById: currentUser.id, requestedDate: today(), decidedById: currentUser.id, decidedDate: today(), decision: 'rejected', notes }
      updateRisk(risk.id, {
        status: 'draft',
        approvalDecisions: pending
          ? risk.approvalDecisions.map(d => d.id === pending.id ? updatedDecision : d)
          : [...risk.approvalDecisions, updatedDecision],
      })
      toast.success('Risk returned to Expert.')
    } else if (rejectTarget.kind === 'risk-closure') {
      const risk = rejectTarget.risk
      const pending = risk.approvalDecisions.find(d => d.type === 'closure' && !d.decidedDate)
      const updatedDecision: ApprovalDecision = pending
        ? { ...pending, decidedById: currentUser.id, decidedDate: today(), decision: 'rejected', notes }
        : { id: newId(), type: 'closure', requestedById: currentUser.id, requestedDate: today(), decidedById: currentUser.id, decidedDate: today(), decision: 'rejected', notes }
      updateRisk(risk.id, {
        status: 'monitoring',
        approvalDecisions: pending
          ? risk.approvalDecisions.map(d => d.id === pending.id ? updatedDecision : d)
          : [...risk.approvalDecisions, updatedDecision],
      })
      toast.success('Closure rejected. Risk returned to Monitoring.')
    } else if (rejectTarget.kind === 'opp-closure') {
      const opp = rejectTarget.opp
      const pending = opp.approvalDecisions.find(d => d.type === 'closure' && !d.decidedDate)
      const updatedDecision: OpportunityApprovalDecision = pending
        ? { ...pending, decidedById: currentUser.id, decidedDate: today(), decision: 'rejected', notes }
        : { id: newId(), type: 'closure', requestedById: currentUser.id, requestedDate: today(), decidedById: currentUser.id, decidedDate: today(), decision: 'rejected', notes }
      updateOpportunity(opp.id, {
        status: 'in_delivery',
        approvalDecisions: pending
          ? opp.approvalDecisions.map(d => d.id === pending.id ? updatedDecision : d)
          : [...opp.approvalDecisions, updatedDecision],
      })
      toast.success('Closure rejected. Opportunity returned to In Delivery.')
    }

    setRejectTarget(null)
    setRejectNotes('')
  }

  // ── Approval cards ──────────────────────────────────────────────────────────

  function RiskPublishCard({ risk }: { risk: Risk }) {
    const pendingDecision = risk.approvalDecisions.find(d => d.type === 'publish' && !d.decidedDate)
    const submittedBy = allUsers.find(u => u.id === (pendingDecision?.requestedById ?? risk.raisedById))
    const owner = allUsers.find(u => u.id === risk.ownerId)
    const evidenceCount = risk.actions.reduce((sum, a) => sum + a.evidence.length, 0)

    return (
      <div className="approval-card">
        <div className="approval-card-header">
          <div className="approval-card-badges">
            <RatingBadge label={risk.inherent.label} score={risk.inherent.score} />
          </div>
          <div>
            <p className="approval-card-title">{risk.referenceNo} — {risk.title}</p>
            <p className="approval-card-meta">
              Submitted for approval by {submittedBy?.name ?? '—'}
              {pendingDecision?.requestedDate ? ` · ${daysAgo(pendingDecision.requestedDate)}` : ''}
            </p>
            <p className="approval-card-meta">
              Owner: {owner?.name ?? '—'} · Category: {CATEGORY_LABELS[risk.category]} · Site: {risk.site}
            </p>
          </div>
        </div>

        {risk.description && (
          <p className="approval-card-excerpt">{excerpt(risk.description)}</p>
        )}
        {risk.existingControls && (
          <p className="approval-card-excerpt">{excerpt(risk.existingControls)}</p>
        )}

        <div className="approval-card-footer">
          <div className="approval-card-stats">
            <span>Actions planned: {risk.actions.length}</span>
            <span>Evidence: {evidenceCount} file{evidenceCount !== 1 ? 's' : ''}</span>
          </div>
          <div className="approval-card-actions">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate({ page: 'register-detail', riskId: risk.id })}
            >
              View Full Risk →
            </Button>
            {isApprover && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { setRejectTarget({ kind: 'risk-publish', risk }); setRejectNotes('') }}
                >
                  Reject
                </Button>
                <Button
                  size="sm"
                  onClick={() => { setApproveTarget({ kind: 'risk-publish', risk }); setApproveNotes('') }}
                >
                  Approve Publish
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    )
  }

  function RiskClosureCard({ risk }: { risk: Risk }) {
    const pendingDecision = risk.approvalDecisions.find(d => d.type === 'closure' && !d.decidedDate)
    const submittedBy = allUsers.find(u => u.id === (pendingDecision?.requestedById ?? risk.raisedById))
    const owner = allUsers.find(u => u.id === risk.ownerId)
    const checks = getClosureChecks(risk)

    return (
      <div className="approval-card">
        <div className="approval-card-header">
          <div className="approval-card-badges">
            <RatingBadge label={risk.inherent.label} score={risk.inherent.score} />
            {risk.residual && (
              <span className="approval-card-meta">Residual: <RatingBadge label={risk.residual.label} score={risk.residual.score} /></span>
            )}
          </div>
          <div>
            <p className="approval-card-title">{risk.referenceNo} — {risk.title}</p>
            <p className="approval-card-meta">
              Submitted for closure by {submittedBy?.name ?? '—'}
              {pendingDecision?.requestedDate ? ` · ${daysAgo(pendingDecision.requestedDate)}` : ''}
            </p>
            <p className="approval-card-meta">
              Owner: {owner?.name ?? '—'} · Category: {CATEGORY_LABELS[risk.category]}
            </p>
          </div>
        </div>

        {risk.closureNotes && (
          <p className="approval-card-excerpt">{excerpt(risk.closureNotes)}</p>
        )}

        <div className="closure-checklist">
          <CheckItem pass={checks.residualScored} label="Residual risk scored" />
          <CheckItem pass={checks.actionsAllDone} label="All actions completed or waived" />
          <CheckItem pass={checks.hasEvidence} label="Evidence present" />
          <CheckItem pass={checks.hasClosureNotes} label="Closure notes recorded" />
        </div>

        <div className="approval-card-footer">
          <div className="approval-card-stats">
            <span>Actions: {risk.actions.length}</span>
            <span>Evidence: {risk.actions.reduce((s, a) => s + a.evidence.length, 0)} file{risk.actions.reduce((s, a) => s + a.evidence.length, 0) !== 1 ? 's' : ''}</span>
          </div>
          <div className="approval-card-actions">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate({ page: 'register-detail', riskId: risk.id })}
            >
              View Full Risk →
            </Button>
            {isApprover && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { setRejectTarget({ kind: 'risk-closure', risk }); setRejectNotes('') }}
                >
                  Reject Closure
                </Button>
                <Button
                  size="sm"
                  onClick={() => { setApproveTarget({ kind: 'risk-closure', risk }); setApproveNotes('') }}
                >
                  Approve Closure
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    )
  }

  function OppClosureCard({ opp }: { opp: Opportunity }) {
    const pendingDecision = opp.approvalDecisions.find(d => d.type === 'closure' && !d.decidedDate)
    const submittedBy = allUsers.find(u => u.id === (pendingDecision?.requestedById ?? opp.raisedById))
    const owner = allUsers.find(u => u.id === opp.ownerId)

    return (
      <div className="approval-card">
        <div className="approval-card-header">
          <div className="approval-card-badges">
            <CategoryBadge category={opp.category} score={opp.score} />
          </div>
          <div>
            <p className="approval-card-title">{opp.referenceNo} — {excerpt(opp.description, 80)}</p>
            <p className="approval-card-meta">
              Process: {opp.processFunction}
            </p>
            <p className="approval-card-meta">
              Submitted for closure by {submittedBy?.name ?? '—'}
              {pendingDecision?.requestedDate ? ` · ${daysAgo(pendingDecision.requestedDate)}` : ''}
            </p>
            <p className="approval-card-meta">
              Owner: {owner?.name ?? '—'}
              {opp.targetDueDate ? ` · Target due: ${formatDate(opp.targetDueDate)}` : ''}
            </p>
          </div>
        </div>

        {opp.description && (
          <p className="approval-card-excerpt">{excerpt(opp.description)}</p>
        )}
        {opp.benefitVerificationEvidence && (
          <p className="approval-card-excerpt">{excerpt(opp.benefitVerificationEvidence)}</p>
        )}

        <div className="closure-checklist">
          <CheckItem
            pass={opp.conformityCheckPass === true}
            label={`Conformity check: ${opp.conformityCheckPass === true ? 'Passed' : opp.conformityCheckPass === false ? 'Failed' : 'Not recorded'}`}
          />
          <CheckItem
            pass={!opp.requiresMOC || Boolean(opp.mocRef?.trim())}
            label={`MOC: ${!opp.requiresMOC ? 'Not required' : opp.mocRef ? `Ref ${opp.mocRef}` : 'Required but not recorded'}`}
          />
        </div>

        <div className="approval-card-footer">
          <div className="approval-card-stats">
            <span>Score: {opp.score}</span>
          </div>
          <div className="approval-card-actions">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate({ page: 'opportunity-detail', opportunityId: opp.id })}
            >
              View Opportunity →
            </Button>
            {isApprover && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { setRejectTarget({ kind: 'opp-closure', opp }); setRejectNotes('') }}
                >
                  Reject
                </Button>
                <Button
                  size="sm"
                  onClick={() => { setApproveTarget({ kind: 'opp-closure', opp }); setApproveNotes('') }}
                >
                  Approve Closure
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    )
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Approval Queue</h1>
          <p className="page-subtitle">
            {totalPending} decision{totalPending !== 1 ? 's' : ''} pending across Risk and Opportunity registers
          </p>
        </div>
        {!isApprover && (
          <span className="role-notice">Viewing as read-only — Approver role required to take action</span>
        )}
      </div>

      {!isApprover && (
        <div className="info-banner">
          You can view the approval queue, but only Approvers can take decisions.
          Switch to the Approver role using the demo switcher in the sidebar.
        </div>
      )}

      <Tabs defaultValue="publish">
        <TabsList>
          <TabsTrigger value="publish">
            Pending Publish
            {pendingPublish.length > 0 && <span className="badge badge-warning tab-badge">{pendingPublish.length}</span>}
          </TabsTrigger>
          <TabsTrigger value="risk-closure">
            Pending Risk Closure
            {pendingRiskClosure.length > 0 && <span className="badge badge-warning tab-badge">{pendingRiskClosure.length}</span>}
          </TabsTrigger>
          <TabsTrigger value="opp-closure">
            Pending Opportunity Closure
            {pendingOppClosure.length > 0 && <span className="badge badge-warning tab-badge">{pendingOppClosure.length}</span>}
          </TabsTrigger>
          <TabsTrigger value="history">Decision History</TabsTrigger>
        </TabsList>

        {/* ── Tab 1: Pending Publish ── */}
        <TabsContent value="publish" className="section-top-spaced">
          {pendingPublish.length === 0
            ? <EmptyState message="No risks are currently awaiting publish approval." />
            : pendingPublish.map(risk => <RiskPublishCard key={risk.id} risk={risk} />)
          }
        </TabsContent>

        {/* ── Tab 2: Pending Risk Closure ── */}
        <TabsContent value="risk-closure" className="section-top-spaced">
          {pendingRiskClosure.length === 0
            ? <EmptyState message="No risks are currently awaiting closure approval." />
            : pendingRiskClosure.map(risk => <RiskClosureCard key={risk.id} risk={risk} />)
          }
        </TabsContent>

        {/* ── Tab 3: Pending Opportunity Closure ── */}
        <TabsContent value="opp-closure" className="section-top-spaced">
          {pendingOppClosure.length === 0
            ? <EmptyState message="No opportunities are currently awaiting closure approval." />
            : pendingOppClosure.map(opp => <OppClosureCard key={opp.id} opp={opp} />)
          }
        </TabsContent>

        {/* ── Tab 4: Decision History ── */}
        <TabsContent value="history" className="section-top-spaced">
          {history.length === 0
            ? <EmptyState message="No approval decisions have been recorded yet." />
            : (
              <div className="data-card">
                <div className="data-card-content">
                  <Table className="dense-table">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Register</TableHead>
                        <TableHead className="register-col-ref">Reference</TableHead>
                        <TableHead>Title / Description</TableHead>
                        <TableHead>Rating / Category</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Decided By</TableHead>
                        <TableHead>Decision</TableHead>
                        <TableHead>Notes</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {history.map((row, i) => (
                        <TableRow key={i}>
                          <TableCell>{formatDate(row.decidedDate)}</TableCell>
                          <TableCell>
                            <span className={`badge ${row.register === 'Risk' ? 'badge-neutral' : 'badge-primary'}`}>
                              {row.register}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className="ref-cell">{row.referenceNo}</span>
                          </TableCell>
                          <TableCell>
                            <span className="cell-truncate" title={row.title}>{row.title}</span>
                          </TableCell>
                          <TableCell>{row.ratingCell}</TableCell>
                          <TableCell>{row.decisionType}</TableCell>
                          <TableCell>{row.decidedByName}</TableCell>
                          <TableCell>
                            <span className={`badge ${row.decision === 'approved' ? 'badge-success' : 'badge-critical'}`}>
                              {row.decision === 'approved' ? 'Approved' : 'Rejected'}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className="cell-truncate approval-notes-cell" title={row.notes ?? ''}>
                              {row.notes ?? '—'}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )
          }
        </TabsContent>
      </Tabs>

      {/* ── Approve AlertDialog ── */}
      <AlertDialog open={Boolean(approveTarget)} onOpenChange={open => { if (!open) { setApproveTarget(null); setApproveNotes('') } }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {approveTarget?.kind === 'risk-publish' && `Approve Publish — ${approveTarget.risk.referenceNo}`}
              {approveTarget?.kind === 'risk-closure' && `Approve Closure — ${approveTarget.risk.referenceNo}`}
              {approveTarget?.kind === 'opp-closure' && `Approve Closure — ${approveTarget.opp.referenceNo}`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {approveTarget?.kind === 'risk-publish' && `This will publish ${approveTarget.risk.referenceNo} to the live register.`}
              {approveTarget?.kind === 'risk-closure' && `This will close ${approveTarget.risk.referenceNo}.`}
              {approveTarget?.kind === 'opp-closure' && `This will close ${approveTarget.opp.referenceNo}.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="form-field">
            <Label htmlFor="approve-notes" className="form-label">Notes (optional)</Label>
            <Textarea
              id="approve-notes"
              value={approveNotes}
              onChange={e => setApproveNotes(e.target.value)}
              placeholder="Add any notes for the audit trail…"
              rows={3}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => { setApproveTarget(null); setApproveNotes('') }}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleApprove}>Confirm Approval</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Reject Dialog ── */}
      <Dialog open={Boolean(rejectTarget)} onOpenChange={open => { if (!open) { setRejectTarget(null); setRejectNotes('') } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {rejectTarget?.kind === 'risk-publish' && `Reject Publish — ${rejectTarget.risk.referenceNo}`}
              {rejectTarget?.kind === 'risk-closure' && `Reject Closure — ${rejectTarget.risk.referenceNo}`}
              {rejectTarget?.kind === 'opp-closure' && `Reject — ${rejectTarget.opp.referenceNo}`}
            </DialogTitle>
          </DialogHeader>
          <div className="form-field">
            <Label htmlFor="reject-notes" className="form-label">Rejection Notes <span className="form-required">*</span></Label>
            <Textarea
              id="reject-notes"
              value={rejectNotes}
              onChange={e => setRejectNotes(e.target.value)}
              placeholder="Explain what changes are required before resubmission…"
              rows={4}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setRejectTarget(null); setRejectNotes('') }}>Cancel</Button>
            <Button variant="destructive" onClick={handleReject}>Reject</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
