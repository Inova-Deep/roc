import { useState } from 'react'
import { format } from 'date-fns'
import { AlertCircle, AlertTriangle, ArrowLeft, ClipboardCheck, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useApp } from '@/context/AppContext'
import {
  isTestOverdue,
  CONTINGENCY_STATUS_LABELS,
  TEST_FREQUENCY_LABELS,
  TEST_METHOD_LABELS,
  type ContingencyPlan,
} from '@/types'
import { ContingencyStatusBadge } from '@/components/contingency/ContingencyStatusBadge'
import { TestResultBadge } from '@/components/contingency/TestResultBadge'
import { RecordTestDialog } from '@/components/contingency/RecordTestDialog'
import { ContingencyFormSheet } from '@/components/contingency/ContingencyFormSheet'
import { toast } from 'sonner'

interface ContingencyDetailProps {
  planId: string
}

function fmtDate(date?: string): string {
  if (!date) return '—'
  return format(new Date(date), 'dd MMM yyyy')
}

const LIFECYCLE: Array<{ key: ContingencyPlan['status']; label: string }> = [
  { key: 'draft', label: 'Draft' },
  { key: 'active', label: 'Active' },
  { key: 'monitoring', label: 'Monitoring' },
  { key: 'suspended', label: 'Suspended' },
  { key: 'archived', label: 'Archived' },
]

const LIFECYCLE_ORDER: Record<ContingencyPlan['status'], number> = {
  draft:      0,
  active:     1,
  monitoring: 2,
  suspended:  3,
  archived:   4,
}

const ACTIVATION_FIELDS: Array<{ key: keyof ContingencyPlan; label: string }> = [
  { key: 'criticalActivity',        label: 'Critical Activity' },
  { key: 'scenario',                label: 'Scenario / Trigger' },
  { key: 'ownerId',                 label: 'Owner' },
  { key: 'actionsToReduceEffect',   label: 'Actions to Reduce Effect' },
  { key: 'responsibilities',        label: 'Responsibilities / Authorities' },
  { key: 'communications',          label: 'Internal & External Communication' },
  { key: 'temporaryQualityControls',label: 'Temporary Quality Controls' },
  { key: 'recoveryRestartCriteria', label: 'Recovery / Restart Criteria' },
  { key: 'testFrequency',           label: 'Test Frequency' },
  { key: 'nextTestDue',             label: 'Next Test Due' },
]

function isUrl(s: string): boolean {
  try { return Boolean(new URL(s)) } catch { return false }
}

function DetailField({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="detail-field">
      <span className="detail-field-label">{label}</span>
      <p className="detail-body detail-body-prewrap">{value || '—'}</p>
    </div>
  )
}

export function ContingencyDetail({ planId }: ContingencyDetailProps) {
  const { getContingencyPlan, allUsers, currentUser, updateContingencyPlan, navigate } = useApp()

  const plan = getContingencyPlan(planId)

  const [editOpen, setEditOpen] = useState(false)
  const [testDialogOpen, setTestDialogOpen] = useState(false)

  if (!plan) {
    return (
      <div className="empty-state empty-state-tall">
        <AlertCircle className="empty-state-icon icon-lg" />
        <p className="empty-state-text">Contingency plan not found.</p>
        <Button variant="outline" onClick={() => navigate({ page: 'contingency-register' })}>
          Back to Contingency Plans
        </Button>
      </div>
    )
  }

  const owner = allUsers.find(u => u.id === plan.ownerId)
  const raisedBy = allUsers.find(u => u.id === plan.raisedById)
  const overdue = isTestOverdue(plan)

  const isExpert = currentUser.role === 'expert' || currentUser.role === 'admin'

  const canRecord = isExpert && (plan.status === 'active' || plan.status === 'monitoring')

  const missingActivationFields = ACTIVATION_FIELDS.filter(f => {
    const val = plan[f.key]
    return !val || (typeof val === 'string' && !val.trim())
  })

  const canActivate = isExpert && plan.status === 'draft' && missingActivationFields.length === 0

  const lifecycleCurrent = LIFECYCLE_ORDER[plan.status]

  function handleActivate() {
    if (!plan) return
    if (missingActivationFields.length > 0) {
      toast.error(`Cannot activate. Missing: ${missingActivationFields.map(f => f.label).join(', ')}.`)
      return
    }
    updateContingencyPlan(plan.id, { status: 'active' })
    toast.success(`${plan.referenceNo} activated.`)
  }

  function handleMoveToMonitoring() {
    if (!plan) return
    updateContingencyPlan(plan.id, { status: 'monitoring' })
    toast.success(`${plan.referenceNo} moved to Monitoring.`)
  }

  function handleSuspend() {
    if (!plan) return
    updateContingencyPlan(plan.id, { status: 'suspended' })
    toast.success(`${plan.referenceNo} suspended.`)
  }

  function handleArchive() {
    if (!plan) return
    updateContingencyPlan(plan.id, { status: 'archived' })
    toast.success(`${plan.referenceNo} archived.`)
  }

  return (
    <div>
      <div className="detail-header">
        <div className="detail-header-row">
          <div className="detail-header-left">
            <Button variant="ghost" size="sm" onClick={() => navigate({ page: 'contingency-register' })}>
              <ArrowLeft className="icon-sm" /> Back
            </Button>
            <span className="ref-cell detail-ref">{plan.referenceNo}</span>
          </div>
          <div className="page-header-actions">
            {isExpert && (
              <Button variant="outline" onClick={() => setEditOpen(true)}>
                <Pencil className="icon-sm" /> Edit
              </Button>
            )}
          </div>
        </div>

        <h1 className="page-title detail-title">{plan.criticalActivity}</h1>

        <div className="detail-meta">
          <span>Owner: {owner?.name ?? '—'}</span>
          <span className="detail-meta-sep">·</span>
          <span>{TEST_FREQUENCY_LABELS[plan.testFrequency]} test</span>
          <ContingencyStatusBadge status={plan.status} />
          {overdue && <span className="badge badge-critical">Test Overdue</span>}
        </div>
      </div>

      <div className="detail-layout detail-layout-spaced">
        <div className="detail-main">
          <Tabs defaultValue="plan">
            <TabsList>
              <TabsTrigger value="plan">Plan Details</TabsTrigger>
              <TabsTrigger value="tests">Tests &amp; Evidence</TabsTrigger>
              <TabsTrigger value="lifecycle">Lifecycle</TabsTrigger>
            </TabsList>

            {/* ── Plan Details ── */}
            <TabsContent value="plan" className="section-top-spaced">
              <div className="detail-section">
                <p className="detail-section-title">Scenario / Trigger</p>
                <p className="detail-body detail-body-prewrap">{plan.scenario}</p>
              </div>

              <div className="detail-section section-top-spaced">
                <p className="detail-section-title">Response</p>
                <DetailField label="Actions to Reduce Effect" value={plan.actionsToReduceEffect} />
                <DetailField label="Responsibilities / Authorities" value={plan.responsibilities} />
                <DetailField label="Internal &amp; External Communication" value={plan.communications} />
                <DetailField label="Temporary Quality Controls" value={plan.temporaryQualityControls} />
                <DetailField label="Recovery / Restart Criteria" value={plan.recoveryRestartCriteria} />
              </div>

              <div className="detail-section section-top-spaced">
                <p className="detail-section-title">Plan Location</p>
                <div className="detail-field">
                  <span className="detail-field-label">Plan Location / Link</span>
                  {plan.planLocationLink ? (
                    isUrl(plan.planLocationLink) ? (
                      <a
                        className="detail-link"
                        href={plan.planLocationLink}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {plan.planLocationLink}
                      </a>
                    ) : (
                      <span className="detail-field-value detail-monospace">{plan.planLocationLink}</span>
                    )
                  ) : (
                    <span className="detail-field-value">—</span>
                  )}
                </div>
              </div>

              {plan.notes && (
                <div className="detail-section section-top-spaced">
                  <p className="detail-section-title">Notes</p>
                  <p className="detail-body detail-body-prewrap">{plan.notes}</p>
                </div>
              )}
            </TabsContent>

            {/* ── Tests & Evidence ── */}
            <TabsContent value="tests" className="section-top-spaced">
              <div className="detail-section">
                <div className="contingency-test-status-row">
                  <div className="contingency-test-next-box">
                    <p className="contingency-test-next-label">Next Test Due</p>
                    <p className={`contingency-test-next-date${overdue ? ' overdue-date' : ''}`}>
                      {fmtDate(plan.nextTestDue)}
                    </p>
                    {overdue
                      ? <span className="badge badge-critical">Overdue</span>
                      : <span className="badge badge-success">Current</span>
                    }
                  </div>

                  <div className="contingency-test-meta-col">
                    <div className="detail-field">
                      <span className="detail-field-label">Test Frequency</span>
                      <span className="detail-field-value">{TEST_FREQUENCY_LABELS[plan.testFrequency]}</span>
                    </div>
                    {plan.testMethod && (
                      <div className="detail-field">
                        <span className="detail-field-label">Test Method (last)</span>
                        <span className="detail-field-value">{TEST_METHOD_LABELS[plan.testMethod]}</span>
                      </div>
                    )}
                    {plan.lastTestDate && (
                      <div className="detail-field">
                        <span className="detail-field-label">Last Test Date</span>
                        <span className="detail-field-value">{fmtDate(plan.lastTestDate)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {plan.testResultEvidence && (
                  <div className="detail-field section-top-spaced">
                    <span className="detail-field-label">Last Test Result Evidence</span>
                    <p className="detail-body detail-body-prewrap">{plan.testResultEvidence}</p>
                  </div>
                )}
              </div>

              {canRecord && (
                <div className="opportunity-inline-actions section-top-spaced">
                  <Button onClick={() => setTestDialogOpen(true)}>
                    <ClipboardCheck className="icon-sm" /> Record New Test
                  </Button>
                </div>
              )}

              <div className="detail-section section-top-spaced">
                <p className="detail-section-title">Test History</p>
                {plan.testHistory.length === 0 ? (
                  <p className="detail-body">No tests recorded yet.</p>
                ) : (
                  <div className="contingency-test-history">
                    {[...plan.testHistory].reverse().map(record => {
                      const tester = allUsers.find(u => u.id === record.testedById)
                      return (
                        <div key={record.id} className="contingency-test-record">
                          <div className="contingency-test-record-head">
                            <span className="contingency-test-record-date">{fmtDate(record.testDate)}</span>
                            <span className="detail-field-value">{TEST_METHOD_LABELS[record.method]}</span>
                            <TestResultBadge result={record.result} />
                          </div>
                          <p className="detail-body detail-body-prewrap">{record.evidenceNotes}</p>
                          <p className="timeline-date">
                            Tested by {tester?.name ?? '—'} · Next test set to {fmtDate(record.nextTestDue)}
                          </p>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </TabsContent>

            {/* ── Lifecycle ── */}
            <TabsContent value="lifecycle" className="section-top-spaced">
              <div className="detail-section">
                <div className="detail-field">
                  <span className="detail-field-label">Status</span>
                  <span className="detail-field-value">{CONTINGENCY_STATUS_LABELS[plan.status]}</span>
                </div>
                <div className="detail-field">
                  <span className="detail-field-label">Raised By</span>
                  <span className="detail-field-value">{raisedBy?.name ?? '—'}</span>
                </div>
                <div className="detail-field">
                  <span className="detail-field-label">Raised Date</span>
                  <span className="detail-field-value">{fmtDate(plan.raisedDate)}</span>
                </div>
                <div className="detail-field">
                  <span className="detail-field-label">Last Review</span>
                  <span className="detail-field-value">{fmtDate(plan.lastReviewDate)}</span>
                </div>
                <div className="detail-field">
                  <span className="detail-field-label">Last Modified</span>
                  <span className="detail-field-value">{fmtDate(plan.lastModifiedDate)}</span>
                </div>
              </div>

              {plan.status === 'draft' && missingActivationFields.length > 0 && (
                <div className="opportunity-warning-box section-top-spaced">
                  <AlertTriangle className="icon-sm" />
                  <div>
                    <p className="detail-field-label">Required before activation:</p>
                    <ul className="contingency-missing-list">
                      {missingActivationFields.map(f => <li key={f.key}>{f.label}</li>)}
                    </ul>
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* Sidebar */}
        <div className="detail-sidebar">
          <div className="detail-section">
            <p className="detail-section-title">Lifecycle</p>
            <div className="opportunity-lifecycle">
              {LIFECYCLE.map((step, index) => {
                if (step.key === 'suspended' && plan.status !== 'suspended') return null
                const stepRank = LIFECYCLE_ORDER[step.key]
                const done = stepRank < lifecycleCurrent
                const active = stepRank === lifecycleCurrent
                const className = active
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

          {overdue && (
            <div className="opportunity-warning-box">
              <AlertTriangle className="icon-sm" />
              <p>Test is overdue. Record a completed test to restore compliance.</p>
            </div>
          )}

          <div className="detail-section">
            <p className="detail-section-title">Actions</p>
            <div className="opportunity-sidebar-actions">
              {canRecord && (
                <Button onClick={() => setTestDialogOpen(true)}>
                  <ClipboardCheck className="icon-sm" /> Record Test
                </Button>
              )}

              {isExpert && plan.status === 'draft' && (
                <Button
                  variant="outline"
                  onClick={handleActivate}
                  disabled={!canActivate}
                  title={!canActivate ? `Missing: ${missingActivationFields.map(f => f.label).join(', ')}` : undefined}
                >
                  Activate Plan
                </Button>
              )}

              {isExpert && plan.status === 'active' && (
                <Button variant="outline" onClick={handleMoveToMonitoring}>
                  Move to Monitoring
                </Button>
              )}

              {isExpert && (plan.status === 'active' || plan.status === 'monitoring') && (
                <Button variant="outline" onClick={handleSuspend}>
                  Suspend
                </Button>
              )}

              {isExpert && (plan.status === 'active' || plan.status === 'monitoring' || plan.status === 'suspended') && (
                <Button variant="outline" onClick={handleArchive}>
                  Archive
                </Button>
              )}
            </div>
          </div>

          <div className="detail-section">
            <p className="detail-section-title">Record Info</p>
            <div className="detail-field">
              <span className="detail-field-label">Plan Owner</span>
              <span className="detail-field-value">{owner?.name ?? '—'}</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">Last Modified</span>
              <span className="detail-field-value">{fmtDate(plan.lastModifiedDate)}</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">Next Test Due</span>
              <span className={`detail-field-value${overdue ? ' overdue-date' : ''}`}>{fmtDate(plan.nextTestDue)}</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">Last Test Date</span>
              <span className="detail-field-value">{fmtDate(plan.lastTestDate)}</span>
            </div>
          </div>
        </div>
      </div>

      <ContingencyFormSheet
        open={editOpen}
        onOpenChange={setEditOpen}
        planId={plan.id}
      />

      <RecordTestDialog
        plan={plan}
        open={testDialogOpen}
        onOpenChange={setTestDialogOpen}
      />
    </div>
  )
}
