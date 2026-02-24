import { useState } from 'react'
import { format } from 'date-fns'
import { ArrowLeft, AlertCircle, CheckCircle2, Lock, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useApp } from '@/context/AppContext'
import {
  BENEFIT_LABELS,
  FEASIBILITY_LABELS,
  type Opportunity,
  type OpportunityApprovalDecision,
} from '@/types'
import { CategoryBadge } from '@/components/opportunity/CategoryBadge'
import { OpportunityStatusBadge } from '@/components/opportunity/OpportunityStatusBadge'
import { OpportunityFormSheet } from '@/components/opportunity/OpportunityFormSheet'
import { toast } from 'sonner'

interface OpportunityDetailProps {
  oppId: string
}

function fmtDate(value?: string): string {
  if (!value) return '—'
  return format(new Date(value), 'dd MMM yyyy')
}

function isPast(date?: string): boolean {
  if (!date) return false
  return new Date(date) < new Date()
}

function makeDecisionId(): string {
  return `oad-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
}

const LIFECYCLE: Array<{ key: Opportunity['status']; label: string }> = [
  { key: 'draft', label: 'Draft' },
  { key: 'active', label: 'Active' },
  { key: 'in_delivery', label: 'In Delivery' },
  { key: 'pending_closure_approval', label: 'Pending Closure Approval' },
  { key: 'closed', label: 'Closed / Implemented' },
  { key: 'archived', label: 'Archived' },
]

const LIFECYCLE_ORDER: Record<Opportunity['status'], number> = {
  draft: 0,
  active: 1,
  in_delivery: 2,
  pending_closure_approval: 3,
  closed: 4,
  archived: 5,
}

function pendingClosureDecision(opportunity: Opportunity): OpportunityApprovalDecision | undefined {
  return [...opportunity.approvalDecisions]
    .reverse()
    .find(d => d.type === 'closure' && !d.decidedDate)
}

export function OpportunityDetail({ oppId }: OpportunityDetailProps) {
  const { getOpportunity, allUsers, currentUser, updateOpportunity, navigate } = useApp()

  const opportunity = getOpportunity(oppId)

  const [editOpen, setEditOpen] = useState(false)
  const [evidenceEditing, setEvidenceEditing] = useState(false)
  const [evidenceDraft, setEvidenceDraft] = useState('')
  const [approverNotes, setApproverNotes] = useState('')

  if (!opportunity) {
    return (
      <div className="empty-state empty-state-tall">
        <AlertCircle className="empty-state-icon icon-lg" />
        <p className="empty-state-text">Opportunity not found.</p>
        <Button variant="outline" className="empty-state-back-btn" onClick={() => navigate({ page: 'opportunity-register' })}>
          Back to Opportunity Register
        </Button>
      </div>
    )
  }

  const owner = allUsers.find(user => user.id === opportunity.ownerId)
  const raisedBy = allUsers.find(user => user.id === opportunity.raisedById)
  const pendingDecision = pendingClosureDecision(opportunity)
  const opportunityId = opportunity.id
  const currentApprovalDecisions = opportunity.approvalDecisions
  const conformityCheckPass = opportunity.conformityCheckPass

  const isExpert = currentUser.role === 'expert' || currentUser.role === 'admin'
  const isApprover = currentUser.role === 'approver' || currentUser.role === 'admin'

  const mediumOrHigh = opportunity.category !== 'low'
  const highCategory = opportunity.category === 'high'

  const canMoveToActive =
    !!opportunity.description.trim() &&
    !!opportunity.processFunction.trim() &&
    !!opportunity.feasibility &&
    !!opportunity.benefit &&
    !!opportunity.ownerId

  const canStartDelivery =
    !mediumOrHigh || (!!opportunity.implementationPlan?.trim() && !!opportunity.targetDueDate)

  const mocSatisfied = !opportunity.requiresMOC || !!opportunity.mocRef?.trim()

  const canCloseLowMedium =
    opportunity.status === 'in_delivery' &&
    !highCategory &&
    opportunity.conformityCheckPass === true &&
    (opportunity.category === 'low' || !!opportunity.benefitVerificationEvidence?.trim()) &&
    mocSatisfied

  const canRequestHighApproval =
    opportunity.status === 'in_delivery' &&
    highCategory &&
    !!opportunity.benefitVerificationEvidence?.trim() &&
    mocSatisfied

  const canArchive = opportunity.status === 'closed'

  function updateStatus(nextStatus: Opportunity['status']) {
    updateOpportunity(opportunityId, { status: nextStatus })
  }

  function handleMoveToActive() {
    if (!canMoveToActive) {
      toast.error('Draft must include description, process/function, F, B, and owner before activation.')
      return
    }
    updateStatus('active')
    toast.success('Opportunity moved to Active')
  }

  function handleStartDelivery() {
    if (!canStartDelivery) {
      toast.error('Medium and High opportunities require implementation plan and target due date before delivery.')
      return
    }
    updateStatus('in_delivery')
    toast.success('Opportunity moved to In Delivery')
  }

  function handleRequestClosureApproval() {
    if (!canRequestHighApproval) {
      toast.error('High opportunities require benefit verification evidence before requesting closure approval.')
      return
    }

    updateOpportunity(opportunityId, {
      status: 'pending_closure_approval',
      approvalDecisions: [
        ...currentApprovalDecisions,
        {
          id: makeDecisionId(),
          type: 'closure',
          requestedById: currentUser.id,
          requestedDate: format(new Date(), 'yyyy-MM-dd'),
        },
      ],
    })
    toast.success('Closure approval requested')
  }

  function handleCloseLowMedium() {
    if (!canCloseLowMedium) {
      toast.error('Closure requirements are not complete (conformity, evidence, or MOC).')
      return
    }

    updateOpportunity(opportunityId, {
      status: 'closed',
      dateClosedImplemented: format(new Date(), 'yyyy-MM-dd'),
    })
    toast.success('Opportunity closed')
  }

  function handleArchive() {
    if (!canArchive) {
      toast.error('Only closed opportunities can be archived.')
      return
    }
    updateStatus('archived')
    toast.success('Opportunity archived')
  }

  function handleApproveClosure() {
    if (!pendingDecision) {
      toast.error('No pending closure approval found.')
      return
    }

    if (conformityCheckPass !== true) {
      toast.error('Conformity check must pass before closure approval.')
      return
    }

    updateOpportunity(opportunityId, {
      status: 'closed',
      dateClosedImplemented: format(new Date(), 'yyyy-MM-dd'),
      approvalDecisions: currentApprovalDecisions.map(decision =>
        decision.id === pendingDecision.id
          ? {
              ...decision,
              decidedById: currentUser.id,
              decidedDate: format(new Date(), 'yyyy-MM-dd'),
              decision: 'approved',
              notes: approverNotes || undefined,
            }
          : decision
      ),
    })
    setApproverNotes('')
    toast.success('Closure approved and opportunity closed')
  }

  function handleRejectClosure() {
    if (!pendingDecision) {
      toast.error('No pending closure approval found.')
      return
    }

    if (!approverNotes.trim()) {
      toast.error('Please provide rejection notes.')
      return
    }

    updateOpportunity(opportunityId, {
      status: 'in_delivery',
      approvalDecisions: currentApprovalDecisions.map(decision =>
        decision.id === pendingDecision.id
          ? {
              ...decision,
              decidedById: currentUser.id,
              decidedDate: format(new Date(), 'yyyy-MM-dd'),
              decision: 'rejected',
              notes: approverNotes,
            }
          : decision
      ),
    })
    setApproverNotes('')
    toast.success('Closure request rejected and returned to In Delivery')
  }

  const scoreLabel = `${opportunity.feasibility} × ${opportunity.benefit} = ${opportunity.score}`

  const lifecycleCurrent = LIFECYCLE_ORDER[opportunity.status]

  return (
    <div>
      <div className="detail-header">
        <div className="detail-header-row">
          <div className="detail-header-left">
            <Button variant="ghost" size="sm" onClick={() => navigate({ page: 'opportunity-register' })}>
              <ArrowLeft className="icon-sm" /> Back
            </Button>
            <span className="ref-cell detail-ref">{opportunity.referenceNo}</span>
          </div>
          <div className="page-header-actions">
            {isExpert && (
              <Button variant="outline" onClick={() => setEditOpen(true)}>
                <Pencil className="icon-sm" /> Edit
              </Button>
            )}
          </div>
        </div>

        <h1 className="page-title detail-title opportunity-detail-title">{opportunity.description}</h1>

        <div className="detail-meta">
          <span>{opportunity.processFunction}</span>
          <span className="detail-meta-sep">·</span>
          <span>Owner: {owner?.name ?? '—'}</span>
          <span className="detail-meta-sep">·</span>
          <span>Raised {fmtDate(opportunity.raisedDate)}</span>
          <OpportunityStatusBadge status={opportunity.status} />
          <CategoryBadge category={opportunity.category} score={opportunity.score} />
        </div>
      </div>

      <div className="detail-layout detail-layout-spaced">
        <div className="detail-main">
          <Tabs defaultValue="overview">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="implementation">Implementation</TabsTrigger>
              <TabsTrigger value="approvals">Approvals</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="section-top-spaced">
              <div className="detail-section">
                <p className="detail-section-title">Opportunity Overview</p>
                <div className="opportunity-score-grid">
                  <div className="opportunity-score-card">
                    <p className="opportunity-score-card-label">Feasibility (F)</p>
                    <p className="opportunity-score-card-value">{opportunity.feasibility}</p>
                    <p className="opportunity-score-card-note">{FEASIBILITY_LABELS[opportunity.feasibility]}</p>
                  </div>
                  <div className="opportunity-score-card">
                    <p className="opportunity-score-card-label">Benefit (B)</p>
                    <p className="opportunity-score-card-value">{opportunity.benefit}</p>
                    <p className="opportunity-score-card-note">{BENEFIT_LABELS[opportunity.benefit]}</p>
                  </div>
                  <div className="opportunity-score-total-card">
                    <p className="opportunity-score-card-label">Score</p>
                    <p className="opportunity-score-card-value">{scoreLabel}</p>
                    <CategoryBadge category={opportunity.category} score={opportunity.score} />
                  </div>
                </div>

                <div className="opportunity-assurance-grid">
                  <div className="detail-field">
                    <span className="detail-field-label">Conformity Check Pass?</span>
                    <span className="detail-field-value">
                      {opportunity.conformityCheckPass === undefined
                        ? 'Not recorded'
                        : opportunity.conformityCheckPass ? 'Yes' : 'No'}
                    </span>
                  </div>
                  <div className="detail-field">
                    <span className="detail-field-label">Requires MOC?</span>
                    <span className="detail-field-value">{opportunity.requiresMOC ? 'Yes' : 'No'}</span>
                  </div>
                  <div className="detail-field">
                    <span className="detail-field-label">MOC Ref</span>
                    <span className="detail-field-value">{opportunity.mocRef || '—'}</span>
                  </div>
                </div>

                {isExpert && opportunity.status !== 'closed' && opportunity.status !== 'archived' && (
                  <div className="opportunity-inline-actions">
                    <Button variant="outline" size="sm" onClick={() => updateOpportunity(opportunityId, { conformityCheckPass: true })}>
                      Mark Conformity: Pass
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => updateOpportunity(opportunityId, { conformityCheckPass: false })}>
                      Mark Conformity: Fail
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => updateOpportunity(opportunityId, { conformityCheckPass: undefined })}>
                      Clear Conformity
                    </Button>
                  </div>
                )}

                {opportunity.notes && (
                  <div className="detail-field">
                    <span className="detail-field-label">Notes</span>
                    <p className="detail-body detail-body-prewrap">{opportunity.notes}</p>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="implementation" className="section-top-spaced">
              <div className="detail-section">
                <p className="detail-section-title">Implementation</p>

                <div className="detail-field">
                  <span className="detail-field-label">Implementation Plan</span>
                  <p className="detail-body detail-body-prewrap">{opportunity.implementationPlan || 'Not yet defined.'}</p>
                </div>

                <div className="detail-field">
                  <span className="detail-field-label">Target Due Date</span>
                  <span className={`detail-field-value${isPast(opportunity.targetDueDate) ? ' overdue-date' : ''}`}>
                    {fmtDate(opportunity.targetDueDate)}
                  </span>
                </div>

                <div className="detail-field">
                  <span className="detail-field-label">Benefit Verification Evidence</span>
                  {evidenceEditing ? (
                    <>
                      <Textarea
                        value={evidenceDraft}
                        onChange={event => setEvidenceDraft(event.target.value)}
                        placeholder="Describe objective evidence demonstrating realised benefit."
                      />
                      <div className="opportunity-inline-actions">
                        <Button
                          size="sm"
                          onClick={() => {
                            updateOpportunity(opportunityId, { benefitVerificationEvidence: evidenceDraft.trim() || undefined })
                            setEvidenceEditing(false)
                            toast.success('Benefit evidence updated')
                          }}
                        >
                          Save
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setEvidenceEditing(false)}>
                          Cancel
                        </Button>
                      </div>
                    </>
                  ) : (
                    <p className="detail-body detail-body-prewrap">
                      {opportunity.benefitVerificationEvidence || 'No evidence recorded yet.'}
                    </p>
                  )}
                </div>

                {isExpert && !evidenceEditing && (
                  <div className="opportunity-inline-actions">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEvidenceDraft(opportunity.benefitVerificationEvidence ?? '')
                        setEvidenceEditing(true)
                      }}
                    >
                      Edit Benefit Evidence
                    </Button>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="approvals" className="section-top-spaced">
              {opportunity.approvalDecisions.length === 0 ? (
                <div className="empty-state">
                  <CheckCircle2 className="empty-state-icon icon-md" />
                  <p className="empty-state-text">No approval records.</p>
                </div>
              ) : (
                <div className="opportunity-approvals-list">
                  {[...opportunity.approvalDecisions].reverse().map(decision => {
                    const requestedBy = allUsers.find(user => user.id === decision.requestedById)
                    const decidedBy = allUsers.find(user => user.id === decision.decidedById)
                    const badgeClass = decision.decision === 'approved'
                      ? 'badge badge-success'
                      : decision.decision === 'rejected'
                        ? 'badge badge-critical'
                        : 'badge badge-warning'

                    return (
                      <div key={decision.id} className="opportunity-approval-card">
                        <div className="approval-head-row">
                          <p className="timeline-title timeline-title-cap">Closure approval</p>
                          <span className={badgeClass}>{decision.decision ?? 'Pending'}</span>
                        </div>
                        <p className="timeline-date">
                          Requested by {requestedBy?.name ?? '—'} on {fmtDate(decision.requestedDate)}
                        </p>
                        {decision.decidedDate && (
                          <p className="timeline-body">
                            {decision.decision === 'approved' ? 'Approved' : 'Rejected'} by {decidedBy?.name ?? '—'} on {fmtDate(decision.decidedDate)}
                          </p>
                        )}
                        {decision.notes && <p className="timeline-body timeline-note-italic">{decision.notes}</p>}
                      </div>
                    )
                  })}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        <div className="detail-sidebar">
          <div className="detail-section">
            <p className="detail-section-title">Lifecycle</p>
            <div className="opportunity-lifecycle">
              {LIFECYCLE.map((step, index) => {
                const stepRank = LIFECYCLE_ORDER[step.key]
                const done = stepRank < lifecycleCurrent
                const active = stepRank === lifecycleCurrent
                const pendingDisabled = step.key === 'pending_closure_approval' && !highCategory
                const className = pendingDisabled
                  ? 'opportunity-lifecycle-step opportunity-lifecycle-step-disabled'
                  : active
                    ? 'opportunity-lifecycle-step opportunity-lifecycle-step-active'
                    : done
                      ? 'opportunity-lifecycle-step opportunity-lifecycle-step-done'
                      : 'opportunity-lifecycle-step'

                return (
                  <div key={step.key}>
                    <div className={className}>{step.label}</div>
                    {index < LIFECYCLE.length - 1 && <div className="opportunity-lifecycle-line" />}
                  </div>
                )
              })}
            </div>
          </div>

          <div className="detail-section">
            <p className="detail-section-title">Actions</p>
            <div className="opportunity-sidebar-actions">
              {isExpert && opportunity.status === 'draft' && (
                <Button onClick={handleMoveToActive} disabled={!canMoveToActive}>
                  Move to Active
                </Button>
              )}

              {isExpert && opportunity.status === 'active' && (
                <Button onClick={handleStartDelivery} disabled={!canStartDelivery}>
                  Start Delivery
                </Button>
              )}

              {isExpert && opportunity.status === 'in_delivery' && highCategory && (
                <Button onClick={handleRequestClosureApproval} disabled={!canRequestHighApproval}>
                  Request Closure Approval
                </Button>
              )}

              {isExpert && opportunity.status === 'in_delivery' && !highCategory && (
                <Button onClick={handleCloseLowMedium} disabled={!canCloseLowMedium}>
                  Close Opportunity
                </Button>
              )}

              {isApprover && opportunity.status === 'pending_closure_approval' && pendingDecision && (
                <>
                  <div className="form-field">
                    <Label className="form-label" htmlFor="opp-approver-notes">Decision Notes</Label>
                    <Textarea
                      id="opp-approver-notes"
                      value={approverNotes}
                      onChange={event => setApproverNotes(event.target.value)}
                      placeholder="Enter approval or rejection notes."
                    />
                  </div>
                  <Button onClick={handleApproveClosure}>Approve Closure</Button>
                  <Button variant="outline" onClick={handleRejectClosure}>Reject Closure</Button>
                </>
              )}

              {isExpert && canArchive && (
                <Button variant="outline" onClick={handleArchive}>Archive</Button>
              )}
            </div>

            {!mocSatisfied && (
              <div className="opportunity-warning-box">
                <Lock className="icon-sm" />
                <p>MOC reference is required before closure because this opportunity requires MOC.</p>
              </div>
            )}
          </div>

          <div className="detail-section">
            <p className="detail-section-title">Record Info</p>
            <div className="detail-field">
              <span className="detail-field-label">Date Identified</span>
              <span className="detail-field-value">{fmtDate(opportunity.dateIdentified)}</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">Raised By</span>
              <span className="detail-field-value">{raisedBy?.name ?? '—'}</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">Raised Date</span>
              <span className="detail-field-value">{fmtDate(opportunity.raisedDate)}</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">Last Modified</span>
              <span className="detail-field-value">{fmtDate(opportunity.lastModifiedDate)}</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">Last Review</span>
              <span className="detail-field-value">{fmtDate(opportunity.lastReviewDate)}</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">Target Due</span>
              <span className={`detail-field-value${isPast(opportunity.targetDueDate) ? ' overdue-date' : ''}`}>
                {fmtDate(opportunity.targetDueDate)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <OpportunityFormSheet
        open={editOpen}
        onOpenChange={setEditOpen}
        oppId={opportunityId}
      />
    </div>
  )
}
