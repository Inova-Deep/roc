import { useState } from 'react'
import { format } from 'date-fns'
import {
  ArrowLeft, Lock, CheckCircle2, XCircle, Clock, AlertCircle,
  Plus, MoreHorizontal, CalendarIcon, Check,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import { useApp } from '@/context/AppContext'
import { RatingBadge } from '@/components/shared/RatingBadge'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { RiskForm, MatrixDisplay } from '@/components/risks/RiskForm'
import {
  CATEGORY_LABELS, IMPACT_LABELS, LIKELIHOOD_LABELS, ACTION_STATUS_LABELS,
  requiresPublishApproval, requiresClosureApproval,
  requiresEvidence,
  type Risk, type ActionStatus, type LikelihoodScore, type ImpactScore,
  buildAssessment,
} from '@/types'
import { toast } from 'sonner'

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmt(d: string) { return format(new Date(d), 'dd MMM yyyy') }
function isOverdue(d: string) { return new Date(d) < new Date() }
function newId() { return `${Date.now()}-${Math.random().toString(36).slice(2, 6)}` }

// ── Lifecycle strip ────────────────────────────────────────────────────────────

const LIFECYCLE: { key: Risk['status']; label: string }[] = [
  { key: 'draft',                    label: 'Draft' },
  { key: 'pending_publish_approval', label: 'Pending Publish' },
  { key: 'active',                   label: 'Active' },
  { key: 'monitoring',               label: 'Monitoring' },
  { key: 'pending_closure_approval', label: 'Pending Closure' },
  { key: 'closed',                   label: 'Closed' },
]

const LIFECYCLE_ORDER: Record<Risk['status'], number> = {
  draft: 0, pending_publish_approval: 1, active: 2,
  monitoring: 3, pending_closure_approval: 4, closed: 5, archived: 6,
}

function LifecycleStrip({ status }: { status: Risk['status'] }) {
  const current = LIFECYCLE_ORDER[status] ?? 0
  return (
    <div className="status-strip">
      {LIFECYCLE.map((step, idx) => {
        const rank = LIFECYCLE_ORDER[step.key]
        const isDone   = rank < current
        const isActive = rank === current
        const cls = isDone ? 'status-step status-step-done'
          : isActive ? 'status-step status-step-active'
          : 'status-step status-step-future'
        return (
          <span key={step.key} className="lifecycle-step-wrap">
            <span className={cls}>
              {isDone && <Check className="icon-xs" />}
              {step.label}
            </span>
            {idx < LIFECYCLE.length - 1 && <span className="status-step-connector">›</span>}
          </span>
        )
      })}
    </div>
  )
}

// ── Mini assessment card ───────────────────────────────────────────────────────

function AssessmentCard({ label, assessment }: { label: string; assessment?: Risk['inherent'] | Risk['residual'] }) {
  if (!assessment) {
    return (
      <div className="assessment-card">
        <p className="assessment-card-title assessment-card-title-compact">{label}</p>
        <div className="empty-state assessment-empty-state">
          <p className="empty-state-text">Not yet recorded</p>
        </div>
      </div>
    )
  }
  const L = assessment.likelihood as LikelihoodScore
  const I = assessment.overallImpact as ImpactScore
  return (
    <div className="assessment-card">
      <p className="assessment-card-title">{label}</p>
      <div className="assessment-layout-row">
        <MatrixDisplay likelihood={L} overallImpact={I} size={32} />
        <div className="assessment-details-col">
          <div className="impact-row">
            <span className="impact-dim">L</span>
            <span>{assessment.likelihood} — {LIKELIHOOD_LABELS[assessment.likelihood as LikelihoodScore]}</span>
          </div>
          <div className="impact-row">
            <span className="impact-dim">Q</span>
            <span>{assessment.impactQ} — {IMPACT_LABELS[assessment.impactQ as ImpactScore]}</span>
          </div>
          <div className="impact-row">
            <span className="impact-dim">H</span>
            <span>{assessment.impactH} — {IMPACT_LABELS[assessment.impactH as ImpactScore]}</span>
          </div>
          <div className="impact-row">
            <span className="impact-dim">S</span>
            <span>{assessment.impactS} — {IMPACT_LABELS[assessment.impactS as ImpactScore]}</span>
          </div>
          <div className="impact-row">
            <span className="impact-dim">E</span>
            <span>{assessment.impactE} — {IMPACT_LABELS[assessment.impactE as ImpactScore]}</span>
          </div>
        </div>
      </div>
      <div className="assessment-score-row">
        <RatingBadge label={assessment.label} score={assessment.score} />
        <span className="assessment-score-caption">Score {assessment.score}/25</span>
      </div>
      <Progress className="assessment-progress" value={(assessment.score / 25) * 100} />
    </div>
  )
}

// ── Add Action dialog ──────────────────────────────────────────────────────────

function AddActionDialog({ open, onClose, onAdd, allUsers }: {
  open: boolean
  onClose: () => void
  onAdd: (title: string, description: string, assigneeId: string, dueDate: string) => void
  allUsers: Risk['actions'][0] extends never ? never : ReturnType<typeof useApp>['allUsers']
}) {
  const [title, setTitle]   = useState('')
  const [desc, setDesc]     = useState('')
  const [assignee, setAssignee] = useState('')
  const [dueDate, setDueDate]   = useState<Date | undefined>()
  const [calOpen, setCalOpen]   = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  function handleSave() {
    const errs: Record<string, string> = {}
    if (!title.trim()) errs.title = 'Required'
    if (!assignee)     errs.assignee = 'Required'
    if (!dueDate)      errs.dueDate = 'Required'
    if (Object.keys(errs).length) { setErrors(errs); return }
    onAdd(title, desc, assignee, dueDate!.toISOString().split('T')[0])
    setTitle(''); setDesc(''); setAssignee(''); setDueDate(undefined); setErrors({})
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Add Mitigation Action</DialogTitle></DialogHeader>
        <div className="dialog-form-stack">
          <div className="form-field">
            <Label className="form-label">Title *</Label>
            <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="What needs to be done?" />
            {errors.title && <p className="form-error">{errors.title}</p>}
          </div>
          <div className="form-field">
            <Label className="form-label">Description</Label>
            <Textarea value={desc} onChange={e => setDesc(e.target.value)} rows={2} placeholder="Additional detail…" />
          </div>
          <div className="form-field">
            <Label className="form-label">Assignee *</Label>
            <Select value={assignee} onValueChange={setAssignee}>
              <SelectTrigger><SelectValue placeholder="Select person…" /></SelectTrigger>
              <SelectContent>
                {allUsers.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
              </SelectContent>
            </Select>
            {errors.assignee && <p className="form-error">{errors.assignee}</p>}
          </div>
          <div className="form-field">
            <Label className="form-label">Due Date *</Label>
            <Popover open={calOpen} onOpenChange={setCalOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" className="form-date-trigger">
                  <CalendarIcon className="icon-sm" />
                  {dueDate ? format(dueDate, 'dd MMM yyyy') : 'Pick a date'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="popover-calendar" align="start">
                <Calendar mode="single" selected={dueDate} onSelect={d => { setDueDate(d); setCalOpen(false) }} captionLayout="dropdown" />
              </PopoverContent>
            </Popover>
            {errors.dueDate && <p className="form-error">{errors.dueDate}</p>}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave}>Add Action</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Record Review dialog ───────────────────────────────────────────────────────

function RecordReviewDialog({ open, onClose, onSave }: {
  open: boolean
  onClose: () => void
  onSave: (data: { contextChanged: boolean; scoringUpdateNeeded: boolean; newActionsRequired: boolean; controlEffectivenessNotes: string; nextReviewDate: string }) => void
}) {
  const [contextChanged, setContextChanged]           = useState(false)
  const [scoringUpdate, setScoringUpdate]             = useState(false)
  const [newActions, setNewActions]                   = useState(false)
  const [notes, setNotes]                             = useState('')
  const [nextDate, setNextDate]                       = useState<Date | undefined>()
  const [calOpen, setCalOpen]                         = useState(false)
  const [dateError, setDateError]                     = useState('')

  function handleSave() {
    if (!nextDate) { setDateError('Required'); return }
    onSave({
      contextChanged, scoringUpdateNeeded: scoringUpdate,
      newActionsRequired: newActions,
      controlEffectivenessNotes: notes,
      nextReviewDate: nextDate.toISOString().split('T')[0],
    })
    setContextChanged(false); setScoringUpdate(false); setNewActions(false)
    setNotes(''); setNextDate(undefined); setDateError('')
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Record Review</DialogTitle></DialogHeader>
        <div className="dialog-form-stack">
          {[
            { id: 'ctx',  label: 'Context changed?',        val: contextChanged, set: setContextChanged },
            { id: 'scr',  label: 'Scoring update needed?',  val: scoringUpdate,  set: setScoringUpdate },
            { id: 'nact', label: 'New actions required?',   val: newActions,     set: setNewActions },
          ].map(r => (
            <div key={r.id} className="switch-row">
              <Switch id={r.id} checked={r.val} onCheckedChange={r.set} />
              <Label htmlFor={r.id} className="form-label switch-label-click">{r.label}</Label>
            </div>
          ))}
          <div className="form-field">
            <Label className="form-label">Control Effectiveness Notes</Label>
            <Textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} placeholder="How are the existing controls performing?" />
          </div>
          <div className="form-field">
            <Label className="form-label">Next Review Date *</Label>
            <Popover open={calOpen} onOpenChange={setCalOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" className="form-date-trigger">
                  <CalendarIcon className="icon-sm" />
                  {nextDate ? format(nextDate, 'dd MMM yyyy') : 'Pick a date'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="popover-calendar" align="start">
                <Calendar mode="single" selected={nextDate} onSelect={d => { setNextDate(d); setCalOpen(false) }} captionLayout="dropdown" />
              </PopoverContent>
            </Popover>
            {dateError && <p className="form-error">{dateError}</p>}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave}>Save Review</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Residual assessment dialog ─────────────────────────────────────────────────

function ResidualDialog({ open, onClose, onSave }: {
  open: boolean
  onClose: () => void
  onSave: (a: Risk['residual']) => void
}) {
  const [l,  setL]  = useState<LikelihoodScore | undefined>()
  const [iQ, setIQ] = useState<ImpactScore | undefined>()
  const [iH, setIH] = useState<ImpactScore | undefined>()
  const [iS, setIS] = useState<ImpactScore | undefined>()
  const [iE, setIE] = useState<ImpactScore | undefined>()
  const [err, setErr] = useState('')

  const assessment = l && iQ && iH && iS && iE
    ? buildAssessment(l, iQ, iH, iS, iE)
    : undefined

  function handleSave() {
    if (!assessment) { setErr('All fields are required'); return }
    onSave(assessment)
    setL(undefined); setIQ(undefined); setIH(undefined); setIS(undefined); setIE(undefined)
    setErr('')
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Record Residual Assessment</DialogTitle></DialogHeader>
        <div className="dialog-form-stack">
          <div className="residual-impact-grid">
            {([['Q', iQ, setIQ], ['H', iH, setIH], ['S', iS, setIS], ['E', iE, setIE]] as [string, ImpactScore | undefined, (v: ImpactScore) => void][]).map(([dim, val, set]) => (
              <div key={dim} className="form-field">
                <Label className="form-label">Impact {dim}</Label>
                <Select value={val?.toString() ?? ''} onValueChange={v => set(Number(v) as ImpactScore)}>
                  <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
                  <SelectContent>
                    {([1,2,3,4,5] as ImpactScore[]).map(i => <SelectItem key={i} value={i.toString()}>{i} — {IMPACT_LABELS[i]}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            ))}
          </div>
          <div className="form-field">
            <Label className="form-label">Likelihood</Label>
            <div className="residual-likelihood-row">
              {([1,2,3,4,5] as LikelihoodScore[]).map(n => (
                <Button
                  key={n}
                  type="button"
                  variant="outline"
                  className={`likelihood-btn residual-likelihood-btn${l === n ? ' likelihood-btn-selected' : ''}`}
                  onClick={() => setL(n)}
                >
                  <div className="residual-likelihood-value">{n}</div>
                </Button>
              ))}
            </div>
          </div>
          {assessment && (
            <div className="residual-assessment-chip">
              <RatingBadge label={assessment.label} score={assessment.score} />
            </div>
          )}
          {err && <p className="form-error">{err}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave}>Save Residual</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Main page ──────────────────────────────────────────────────────────────────

function RiskDetailView({ risk }: { risk: Risk }) {
  const { updateRisk, currentUser, allUsers, navigate } = useApp()

  // ── All hooks first (no early returns before this block) ───────────────────

  const [isEditing,        setIsEditing]        = useState(false)
  const [addActionOpen,    setAddActionOpen]    = useState(false)
  const [reviewOpen,       setReviewOpen]       = useState(false)
  const [residualOpen,     setResidualOpen]     = useState(false)
  const [confirmOpen,      setConfirmOpen]      = useState(false)
  const [confirmAction,    setConfirmAction]    = useState<'publish' | 'submit_approval' | 'monitoring' | 'closure' | 'approve_publish' | 'approve_closure'>('publish')
  const [rejectOpen,       setRejectOpen]       = useState(false)
  const [rejectType,       setRejectType]       = useState<'publish' | 'closure'>('publish')
  const [rejectNotes,      setRejectNotes]      = useState('')
  const [closureNotes,     setClosureNotes]     = useState(risk.closureNotes ?? '')
  const [closureNotesOpen, setClosureNotesOpen] = useState(false)

  // ── Edit mode (conditional return after all hooks) ─────────────────────────

  if (isEditing) {
    return (
      <RiskForm
        mode="edit"
        initialRisk={risk}
        onSuccess={() => setIsEditing(false)}
        onCancel={() => setIsEditing(false)}
      />
    )
  }

  // ── Permissions ────────────────────────────────────────────────────────────

  const isExpert   = currentUser.role === 'expert' || currentUser.role === 'admin'
  const isApprover = currentUser.role === 'approver' || currentUser.role === 'admin'

  // ── Closure prerequisites ──────────────────────────────────────────────────

  const prereqs = {
    residualScored:   !!risk.residual,
    actionsComplete:  risk.actions.every(a => a.status === 'completed' || a.status === 'verified' || !!a.waivedRationale),
    evidencePresent:  !requiresEvidence(risk.inherent.label) ||
                      risk.actions.some(a => a.evidence.length > 0) ||
                      !!risk.residual,
    closureNotesFilled: !!risk.closureNotes?.trim(),
  }
  const prereqsMet = Object.values(prereqs).every(Boolean)

  // ── State transitions ──────────────────────────────────────────────────────

  function triggerConfirm(action: typeof confirmAction) {
    setConfirmAction(action)
    setConfirmOpen(true)
  }

  function handleConfirm() {
    const now = new Date().toISOString().split('T')[0]
    const userId = currentUser.id
    switch (confirmAction) {
      case 'publish':
        updateRisk(risk.id, { status: 'active' })
        toast.success('Risk published')
        break
      case 'submit_approval':
        updateRisk(risk.id, {
          status: 'pending_publish_approval',
          approvalDecisions: [...risk.approvalDecisions, {
            id: newId(), type: 'publish', requestedById: userId, requestedDate: now,
          }],
        })
        toast.success('Submitted for Approver review')
        break
      case 'monitoring':
        updateRisk(risk.id, { status: 'monitoring' })
        toast.success('Moved to Monitoring')
        break
      case 'closure':
        updateRisk(risk.id, {
          status: requiresClosureApproval(risk.inherent.label) ? 'pending_closure_approval' : 'closed',
          closureNotes,
          approvalDecisions: requiresClosureApproval(risk.inherent.label) ? [...risk.approvalDecisions, {
            id: newId(), type: 'closure', requestedById: userId, requestedDate: now,
          }] : risk.approvalDecisions,
        })
        toast.success(requiresClosureApproval(risk.inherent.label) ? 'Closure submitted for Approver review' : 'Risk closed')
        break
      case 'approve_publish':
        updateRisk(risk.id, {
          status: 'active',
          approvalDecisions: risk.approvalDecisions.map(d =>
            d.type === 'publish' && !d.decidedDate
              ? { ...d, decidedById: userId, decidedDate: now, decision: 'approved' }
              : d
          ),
        })
        toast.success('Publish approved')
        break
      case 'approve_closure':
        updateRisk(risk.id, {
          status: 'closed',
          approvalDecisions: risk.approvalDecisions.map(d =>
            d.type === 'closure' && !d.decidedDate
              ? { ...d, decidedById: userId, decidedDate: now, decision: 'approved' }
              : d
          ),
        })
        toast.success('Closure approved — risk closed')
        break
    }
    setConfirmOpen(false)
  }

  function handleReject() {
    const now = new Date().toISOString().split('T')[0]
    updateRisk(risk.id, {
      status: rejectType === 'publish' ? 'draft' : 'monitoring',
      approvalDecisions: risk.approvalDecisions.map(d =>
        d.type === rejectType && !d.decidedDate
          ? { ...d, decidedById: currentUser.id, decidedDate: now, decision: 'rejected', notes: rejectNotes }
          : d
      ),
    })
    toast.success(`${rejectType === 'publish' ? 'Publish' : 'Closure'} rejected — returned to ${rejectType === 'publish' ? 'Draft' : 'Monitoring'}`)
    setRejectOpen(false)
    setRejectNotes('')
  }

  function handleAddAction(title: string, description: string, assigneeId: string, dueDate: string) {
    const action = { id: newId(), title, description, assigneeId, dueDate, status: 'draft' as const, evidence: [] }
    updateRisk(risk.id, { actions: [...risk.actions, action] })
    toast.success('Action added')
  }

  function handleActionStatus(actionId: string, status: ActionStatus) {
    updateRisk(risk.id, {
      actions: risk.actions.map(a => a.id === actionId ? { ...a, status, completedDate: status === 'completed' ? new Date().toISOString().split('T')[0] : a.completedDate } : a),
    })
  }

  // ── Derived ────────────────────────────────────────────────────────────────

  const owner = allUsers.find(u => u.id === risk.ownerId)

  // ── Render ─────────────────────────────────────────────────────────────────

  const CONFIRM_LABELS: Record<typeof confirmAction, { title: string; desc: string; cta: string }> = {
    publish:         { title: 'Publish Risk', desc: 'This risk will become Active on the register.', cta: 'Publish' },
    submit_approval: { title: 'Submit for Approval', desc: 'An Approver will be notified to review this risk.', cta: 'Submit' },
    monitoring:      { title: 'Move to Monitoring', desc: 'The risk will enter Monitoring status.', cta: 'Move to Monitoring' },
    closure:         { title: 'Submit for Closure', desc: requiresClosureApproval(risk.inherent.label) ? 'An Approver will review the closure request.' : 'The risk will be closed immediately.', cta: requiresClosureApproval(risk.inherent.label) ? 'Submit' : 'Close Risk' },
    approve_publish: { title: 'Approve Publish', desc: 'This risk will become Active on the register.', cta: 'Approve' },
    approve_closure: { title: 'Approve Closure', desc: 'This risk will be permanently closed.', cta: 'Approve Closure' },
  }

  return (
    <div>
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="detail-header">
        <div className="detail-header-row">
          <div className="detail-header-left">
            <Button variant="ghost" size="sm" onClick={() => navigate({ page: 'register' })}>
              <ArrowLeft className="icon-sm" /> Back
            </Button>
            <span className="ref-cell detail-ref">{risk.referenceNo}</span>
            {risk.isConfidential && (
              <span className="badge badge-neutral detail-confidential-pill">
                <Lock className="icon-xs" /> Confidential
              </span>
            )}
          </div>
          <div className="page-header-actions">
            {/* Expert actions */}
            {isExpert && risk.status === 'draft' && (
              requiresPublishApproval(risk.inherent.label)
                ? <Button onClick={() => triggerConfirm('submit_approval')}>Submit for Approval</Button>
                : <Button onClick={() => triggerConfirm('publish')}>Publish</Button>
            )}
            {isExpert && risk.status === 'active' && (
              <>
                <Button variant="outline" onClick={() => triggerConfirm('monitoring')}>Move to Monitoring</Button>
                {prereqsMet
                  ? <Button onClick={() => triggerConfirm('closure')}>Submit for Closure</Button>
                  : <Button variant="outline" onClick={() => setClosureNotesOpen(true)}>Prepare Closure</Button>
                }
              </>
            )}
            {isExpert && risk.status === 'monitoring' && (
              prereqsMet
                ? <Button onClick={() => triggerConfirm('closure')}>Submit for Closure</Button>
                : <Button variant="outline" onClick={() => setClosureNotesOpen(true)}>Prepare Closure</Button>
            )}
            {/* Approver actions */}
            {isApprover && risk.status === 'pending_publish_approval' && (
              <>
                <Button variant="outline" onClick={() => { setRejectType('publish'); setRejectOpen(true) }}>Reject</Button>
                <Button onClick={() => triggerConfirm('approve_publish')}>Approve Publish</Button>
              </>
            )}
            {isApprover && risk.status === 'pending_closure_approval' && (
              <>
                <Button variant="outline" onClick={() => { setRejectType('closure'); setRejectOpen(true) }}>Reject</Button>
                <Button onClick={() => triggerConfirm('approve_closure')}>Approve Closure</Button>
              </>
            )}
            {isExpert && !['closed', 'archived', 'pending_publish_approval', 'pending_closure_approval'].includes(risk.status) && (
              <Button variant="outline" onClick={() => setIsEditing(true)}>Edit</Button>
            )}
          </div>
        </div>

        <h1 className="page-title detail-title">{risk.title}</h1>
        <div className="detail-meta">
          <span>{CATEGORY_LABELS[risk.category]}</span>
          <span className="detail-meta-sep">·</span>
          <span>{risk.site}{risk.area ? ` / ${risk.area}` : ''}</span>
          <span className="detail-meta-sep">·</span>
          <span>Owner: {owner?.name ?? '—'}</span>
          <span className="detail-meta-sep">·</span>
          <span>Raised {fmt(risk.raisedDate)}</span>
          <StatusBadge status={risk.status} />
          <RatingBadge label={risk.inherent.label} score={risk.inherent.score} />
        </div>

        <LifecycleStrip status={risk.status} />
      </div>

      {/* ── Tabs ────────────────────────────────────────────────────────────── */}
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="assessment">Assessment</TabsTrigger>
          <TabsTrigger value="actions">Actions ({risk.actions.length})</TabsTrigger>
          <TabsTrigger value="reviews">Reviews ({risk.reviews.length})</TabsTrigger>
          <TabsTrigger value="approvals">Approvals ({risk.approvalDecisions.length})</TabsTrigger>
          {(isExpert) && <TabsTrigger value="audit">Audit</TabsTrigger>}
        </TabsList>

        {/* ── Overview ──────────────────────────────────────────────────────── */}
        <TabsContent value="overview">
          <div className="detail-layout detail-layout-spaced">
            <div className="detail-main">
              <div className="detail-section">
                <p className="detail-section-title">Description</p>
                <p className="detail-body detail-body-prewrap">{risk.description}</p>
              </div>
              <div className="detail-section">
                <p className="detail-section-title">Existing Controls</p>
                <p className="detail-body detail-body-prewrap">{risk.existingControls}</p>
              </div>
              {risk.isConfidential && (
                <div className="detail-section detail-section-confidential">
                  <p className="detail-section-title detail-section-title-inline">
                    <Lock className="icon-xs" /> Confidentiality
                  </p>
                  <p className="detail-body">{risk.confidentialReason}</p>
                  <p className="form-description detail-note-top">Visible to Expert, Approver, and Admin only.</p>
                </div>
              )}
              {risk.closureNotes && (
                <div className="detail-section">
                  <p className="detail-section-title">Closure Notes</p>
                  <p className="detail-body">{risk.closureNotes}</p>
                </div>
              )}
            </div>
            <div className="detail-sidebar">
              <div className="detail-section">
                <p className="detail-section-title">Scope</p>
                {[
                  ['Site', risk.site], ['Area', risk.area], ['Process', risk.process], ['Project', risk.project],
                ].filter(([, v]) => v).map(([label, val]) => (
                  <div key={label as string} className="detail-field">
                    <span className="detail-field-label">{label}</span>
                    <span className="detail-field-value">{val}</span>
                  </div>
                ))}
              </div>
              <div className="detail-section">
                <p className="detail-section-title">Review Schedule</p>
                <div className="detail-field">
                  <span className="detail-field-label">Cadence</span>
                  <span className="detail-field-value">Every {risk.reviewCadenceWeeks} weeks</span>
                </div>
                <div className="detail-field">
                  <span className="detail-field-label">Next Review</span>
                  <span className={`detail-field-value${isOverdue(risk.nextReviewDate) ? ' overdue-date' : ''}`}>
                    {fmt(risk.nextReviewDate)}
                  </span>
                </div>
                {risk.reviews.length > 0 && (
                  <div className="detail-field">
                    <span className="detail-field-label">Last Reviewed</span>
                    <span className="detail-field-value">{fmt(risk.reviews[risk.reviews.length - 1].reviewedDate)}</span>
                  </div>
                )}
              </div>
              {/* Closure checklist (if working towards closure) */}
              {(isExpert && ['active', 'monitoring'].includes(risk.status)) && (
                <div className="detail-section">
                  <p className="detail-section-title">Closure Prerequisites</p>
                  {([
                    ['Residual scoring recorded', prereqs.residualScored],
                    ['All actions complete', prereqs.actionsComplete],
                    ['Evidence present', prereqs.evidencePresent],
                    ['Closure notes filled', prereqs.closureNotesFilled],
                  ] as [string, boolean][]).map(([label, met]) => (
                    <div key={label} className="closure-check-item">
                      {met
                        ? <CheckCircle2 className="icon-xs closure-check-pass" />
                        : <XCircle className="icon-xs closure-check-fail" />}
                      <span className={met ? 'closure-item-label' : 'closure-item-label closure-item-label-fail'}>{label}</span>
                    </div>
                  ))}
                  {!prereqs.residualScored && (
                    <Button size="sm" variant="outline" className="closure-action-btn closure-action-btn-spaced" onClick={() => setResidualOpen(true)}>
                      Record Residual Assessment
                    </Button>
                  )}
                  {!prereqs.closureNotesFilled && (
                    <Button size="sm" variant="outline" className="closure-action-btn closure-action-btn-tight" onClick={() => setClosureNotesOpen(true)}>
                      Add Closure Notes
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* ── Assessment ────────────────────────────────────────────────────── */}
        <TabsContent value="assessment">
          <div className="assessment-grid section-top-spaced">
            <AssessmentCard label="Inherent Assessment" assessment={risk.inherent} />
            <AssessmentCard label="Residual Assessment" assessment={risk.residual} />
          </div>
          {isExpert && !risk.residual && (
            <Button variant="outline" className="section-top-button" onClick={() => setResidualOpen(true)}>
              Record Residual Assessment
            </Button>
          )}
        </TabsContent>

        {/* ── Actions ───────────────────────────────────────────────────────── */}
        <TabsContent value="actions">
          <div className="section-top-spaced">
            <div className="section-header-end">
              {isExpert && (
                <Button size="sm" onClick={() => setAddActionOpen(true)}>
                  <Plus className="icon-sm" /> Add Action
                </Button>
              )}
            </div>
            {risk.actions.length === 0 ? (
              <div className="empty-state">
                <AlertCircle className="empty-state-icon icon-md" />
                <p className="empty-state-text">No mitigation actions yet.</p>
              </div>
            ) : (
              risk.actions.map(action => {
                const assignee = allUsers.find(u => u.id === action.assigneeId)
                const duePast  = action.status !== 'completed' && action.status !== 'verified' && isOverdue(action.dueDate)
                return (
                  <div key={action.id} className="action-card">
                    <div className="action-card-header">
                      <div className="action-main">
                        <p className="action-title">{action.title}</p>
                        {action.description && <p className="action-desc">{action.description}</p>}
                      </div>
                      <div className="action-status-controls">
                        <span className="badge badge-neutral">{ACTION_STATUS_LABELS[action.status]}</span>
                        {isExpert && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="table-action-btn" aria-label="Change status">
                                <MoreHorizontal className="icon-xs" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {(['draft', 'in_progress', 'completed', 'verified'] as ActionStatus[]).map(s => (
                                <DropdownMenuItem key={s} onClick={() => handleActionStatus(action.id, s)}>
                                  {action.status === s && <Check className="icon-xs action-check-icon" />}
                                  {ACTION_STATUS_LABELS[s]}
                                </DropdownMenuItem>
                              ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                    </div>
                    <div className="action-card-meta">
                      {assignee && (
                        <span className="assignee-meta">
                          <span className="table-avatar assignee-avatar-sm">{assignee.initials}</span>
                          {assignee.name}
                        </span>
                      )}
                      <span className="due-meta">
                        <Clock className="icon-xs" />
                        <span className={duePast ? 'overdue-date' : ''}>{fmt(action.dueDate)}</span>
                      </span>
                      {action.evidence.length > 0 && (
                        <span className="badge badge-neutral">{action.evidence.length} file{action.evidence.length !== 1 ? 's' : ''}</span>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </TabsContent>

        {/* ── Reviews ───────────────────────────────────────────────────────── */}
        <TabsContent value="reviews">
          <div className="section-top-spaced">
            {isExpert && (
              <div className="section-header-end">
                <Button size="sm" onClick={() => setReviewOpen(true)}>
                  <Plus className="icon-sm" /> Record Review
                </Button>
              </div>
            )}
            {risk.reviews.length === 0 ? (
              <div className="empty-state">
                <AlertCircle className="empty-state-icon icon-md" />
                <p className="empty-state-text">No reviews recorded yet.</p>
              </div>
            ) : (
              <div className="timeline">
                {[...risk.reviews].reverse().map(review => {
                  const reviewer = allUsers.find(u => u.id === review.reviewedById)
                  return (
                    <div key={review.id} className="timeline-item">
                      <div className="timeline-dot" />
                      <div className="timeline-content">
                        <p className="timeline-title">Reviewed by {reviewer?.name ?? '—'}</p>
                        <p className="timeline-date">{fmt(review.reviewedDate)}</p>
                        {review.controlEffectivenessNotes && (
                          <p className="timeline-body">{review.controlEffectivenessNotes}</p>
                        )}
                        <div className="section-badges-row">
                          {review.contextChanged && <span className="badge badge-warning">Context changed</span>}
                          {review.scoringUpdateNeeded && <span className="badge badge-warning">Scoring update needed</span>}
                          {review.newActionsRequired && <span className="badge badge-warning">New actions required</span>}
                        </div>
                        <p className="review-next-note">
                          Next review: {fmt(review.nextReviewDate)}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </TabsContent>

        {/* ── Approvals ─────────────────────────────────────────────────────── */}
        <TabsContent value="approvals">
          <div className="section-top-spaced">
            {risk.approvalDecisions.length === 0 ? (
              <div className="empty-state">
                <CheckCircle2 className="empty-state-icon icon-md" />
                <p className="empty-state-text">No approval history.</p>
              </div>
            ) : (
              <div className="timeline">
                {[...risk.approvalDecisions].reverse().map(d => {
                  const requester = allUsers.find(u => u.id === d.requestedById)
                  const decider   = allUsers.find(u => u.id === d.decidedById)
                  const badge = d.decision === 'approved' ? 'badge-success'
                    : d.decision === 'rejected' ? 'badge-critical'
                    : 'badge-warning'
                  return (
                    <div key={d.id} className="timeline-item">
                      <div className={`timeline-dot${!d.decision ? ' timeline-dot-neutral' : ''}`} />
                      <div className="timeline-content">
                        <div className="approval-head-row">
                          <p className="timeline-title timeline-title-cap">{d.type} approval</p>
                          <span className={`badge ${badge}`}>{d.decision ?? 'Pending'}</span>
                        </div>
                        <p className="timeline-date">Requested by {requester?.name ?? '—'} on {fmt(d.requestedDate)}</p>
                        {d.decidedDate && (
                          <p className="timeline-body">
                            {d.decision === 'approved' ? 'Approved' : 'Rejected'} by {decider?.name ?? '—'} on {fmt(d.decidedDate)}
                          </p>
                        )}
                        {d.notes && <p className="timeline-body timeline-note-italic">{d.notes}</p>}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </TabsContent>

        {/* ── Audit ─────────────────────────────────────────────────────────── */}
        {isExpert && (
          <TabsContent value="audit">
            <div className="section-top-spaced">
              <div className="timeline">
                {[
                  { id: 'raised', date: risk.raisedDate, title: 'Risk raised', by: allUsers.find(u => u.id === risk.raisedById)?.name },
                  ...risk.approvalDecisions.map(d => ({
                    id: d.id,
                    date: d.decidedDate ?? d.requestedDate,
                    title: d.decidedDate
                      ? `${d.type === 'publish' ? 'Publish' : 'Closure'} ${d.decision}`
                      : `${d.type === 'publish' ? 'Publish' : 'Closure'} submitted`,
                    by: d.decidedDate
                      ? allUsers.find(u => u.id === d.decidedById)?.name
                      : allUsers.find(u => u.id === d.requestedById)?.name,
                  })),
                  ...risk.reviews.map(r => ({
                    id: r.id,
                    date: r.reviewedDate,
                    title: 'Review recorded',
                    by: allUsers.find(u => u.id === r.reviewedById)?.name,
                  })),
                ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(e => (
                  <div key={e.id} className="timeline-item">
                    <div className="timeline-dot timeline-dot-neutral" />
                    <div className="timeline-content">
                      <p className="timeline-title">{e.title}</p>
                      <p className="timeline-date">{fmt(e.date)}{e.by ? ` · ${e.by}` : ''}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>
        )}
      </Tabs>

      {/* ── Dialogs ──────────────────────────────────────────────────────────── */}

      {/* Confirm action */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{CONFIRM_LABELS[confirmAction]?.title}</AlertDialogTitle>
            <AlertDialogDescription>{CONFIRM_LABELS[confirmAction]?.desc}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirm}>{CONFIRM_LABELS[confirmAction]?.cta}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reject (needs notes) */}
      <Dialog open={rejectOpen} onOpenChange={v => { if (!v) setRejectOpen(false) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject {rejectType === 'publish' ? 'Publish' : 'Closure'}</DialogTitle>
          </DialogHeader>
          <div className="form-field dialog-field-block">
            <Label className="form-label">Rejection Notes</Label>
            <Textarea value={rejectNotes} onChange={e => setRejectNotes(e.target.value)} rows={3} placeholder="Reason for rejection…" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOpen(false)}>Cancel</Button>
            <Button onClick={handleReject}>Reject</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Closure notes */}
      <Dialog open={closureNotesOpen} onOpenChange={v => { if (!v) setClosureNotesOpen(false) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Closure Notes</DialogTitle></DialogHeader>
          <div className="form-field dialog-field-block">
            <Label className="form-label">Notes</Label>
            <Textarea value={closureNotes} onChange={e => setClosureNotes(e.target.value)} rows={4} placeholder="Describe the closure rationale…" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setClosureNotesOpen(false)}>Cancel</Button>
            <Button onClick={() => { updateRisk(risk.id, { closureNotes }); setClosureNotesOpen(false); toast.success('Closure notes saved') }}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add action */}
      <AddActionDialog
        open={addActionOpen}
        onClose={() => setAddActionOpen(false)}
        onAdd={handleAddAction}
        allUsers={allUsers}
      />

      {/* Record review */}
      <RecordReviewDialog
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        onSave={data => {
          updateRisk(risk.id, {
            reviews: [...risk.reviews, { id: newId(), reviewedById: currentUser.id, reviewedDate: new Date().toISOString().split('T')[0], ...data }],
            nextReviewDate: data.nextReviewDate,
          })
          toast.success('Review recorded')
        }}
      />

      {/* Residual assessment */}
      <ResidualDialog
        open={residualOpen}
        onClose={() => setResidualOpen(false)}
        onSave={residual => { updateRisk(risk.id, { residual }); toast.success('Residual assessment recorded') }}
      />
    </div>
  )
}

export function RiskDetailPage() {
  const { view, getRisk, currentUser, navigate } = useApp()

  if (view.riskId === 'new') {
    return (
      <RiskForm
        mode="create"
        onSuccess={r => navigate({ page: 'register-detail', riskId: r.id })}
        onCancel={() => navigate({ page: 'register' })}
      />
    )
  }

  const risk = getRisk(view.riskId ?? '')

  if (!risk) {
    return (
      <div className="empty-state empty-state-tall">
        <AlertCircle className="empty-state-icon icon-lg" />
        <p className="empty-state-text">Risk not found.</p>
        <Button variant="outline" className="empty-state-back-btn" onClick={() => navigate({ page: 'register' })}>
          Back to Register
        </Button>
      </div>
    )
  }

  const canViewConfidential = ['expert', 'approver', 'admin'].includes(currentUser.role)
  if (risk.isConfidential && !canViewConfidential) {
    return (
      <div className="empty-state empty-state-tall">
        <Lock className="empty-state-icon icon-lg" />
        <p className="empty-state-text">You do not have access to this risk.</p>
        <Button variant="outline" className="empty-state-back-btn" onClick={() => navigate({ page: 'register' })}>
          Back to Register
        </Button>
      </div>
    )
  }

  return <RiskDetailView risk={risk} />
}
