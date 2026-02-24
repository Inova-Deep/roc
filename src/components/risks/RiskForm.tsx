import { useState, useEffect } from 'react'
import { format } from 'date-fns'
import { CalendarIcon, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import { useApp } from '@/context/AppContext'
import { RatingBadge } from '@/components/shared/RatingBadge'
import {
  type Risk, type LikelihoodScore, type ImpactScore, type RiskCategory,
  type RatingLabel,
  RISK_MATRIX, IMPACT_LABELS, LIKELIHOOD_LABELS, CATEGORY_LABELS,
  REVIEW_CADENCE_DEFAULTS, buildAssessment, requiresPublishApproval,
} from '@/types'
import { toast } from 'sonner'

// ── Props ──────────────────────────────────────────────────────────────────────

export interface RiskFormProps {
  mode: 'create' | 'edit'
  initialRisk?: Partial<Risk>
  onSuccess: (risk: Risk) => void
  onCancel: () => void
}

// ── Impact dimension select ────────────────────────────────────────────────────

function ImpactSelect({ label, value, onChange, error }: {
  label: string
  value: ImpactScore | undefined
  onChange: (v: ImpactScore) => void
  error?: string
}) {
  return (
    <div className="form-field">
      <Label className="form-label">{label}</Label>
      <Select value={value?.toString() ?? ''} onValueChange={v => onChange(Number(v) as ImpactScore)}>
        <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
        <SelectContent>
          {([1, 2, 3, 4, 5] as ImpactScore[]).map(i => (
            <SelectItem key={i} value={i.toString()}>{i} — {IMPACT_LABELS[i]}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && <p className="form-error">{error}</p>}
    </div>
  )
}

// ── 5×5 Matrix display (read-only visual) ─────────────────────────────────────

export function MatrixDisplay({ likelihood, overallImpact, size = 40 }: {
  likelihood?: LikelihoodScore
  overallImpact?: ImpactScore
  size?: number
}) {
  const MATRIX_SIZE_CLASS: Record<number, string> = {
    32: 'matrix-size-sm',
    36: 'matrix-size-md',
    40: 'matrix-size-lg',
  }

  const MATRIX_RATING_CLASS: Record<RatingLabel, string> = {
    very_low: 'matrix-rating-very-low',
    low: 'matrix-rating-low',
    medium: 'matrix-rating-medium',
    high: 'matrix-rating-high',
    very_high: 'matrix-rating-very-high',
    extreme: 'matrix-rating-extreme',
  }

  const sizeClass = MATRIX_SIZE_CLASS[size] ?? 'matrix-size-lg'
  const cells: React.ReactNode[] = []
  cells.push(<div key="corner" />)
  for (let i = 1; i <= 5; i++) {
    cells.push(
      <div key={`ilbl-${i}`} className="matrix-index-label-top">
        {i}
      </div>
    )
  }
  for (let l = 5; l >= 1; l--) {
    const lScore = l as LikelihoodScore
    cells.push(
      <div key={`llbl-${l}`} className="matrix-index-label-left">
        {l}
      </div>
    )
    for (let i = 1; i <= 5; i++) {
      const iScore = i as ImpactScore
      const label = RISK_MATRIX[lScore][iScore]
      const isSelected = lScore === likelihood && iScore === overallImpact
      cells.push(
        <div
          key={`${l}-${i}`}
          className={`matrix-cell ${MATRIX_RATING_CLASS[label]}${isSelected ? ' matrix-cell-selected' : ''}`}
        />
      )
    }
  }
  return (
    <div className={`matrix-grid ${sizeClass}`}>
      {cells}
    </div>
  )
}

// ── Main form ──────────────────────────────────────────────────────────────────

export function RiskForm({ mode, initialRisk, onSuccess, onCancel }: RiskFormProps) {
  const { addRisk, updateRisk, currentUser, allUsers } = useApp()

  const [title, setTitle] = useState(initialRisk?.title ?? '')
  const [description, setDescription] = useState(initialRisk?.description ?? '')
  const [category, setCategory] = useState<RiskCategory | ''>(initialRisk?.category ?? '')
  const [site, setSite] = useState(initialRisk?.site ?? '')
  const [area, setArea] = useState(initialRisk?.area ?? '')
  const [process, setProcess] = useState(initialRisk?.process ?? '')
  const [project, setProject] = useState(initialRisk?.project ?? '')
  const [ownerId, setOwnerId] = useState(initialRisk?.ownerId ?? currentUser.id)
  const [existingControls, setExistingControls] = useState(initialRisk?.existingControls ?? '')

  const [likelihood, setLikelihood] = useState<LikelihoodScore | undefined>(initialRisk?.inherent?.likelihood)
  const [impactQ, setImpactQ] = useState<ImpactScore | undefined>(initialRisk?.inherent?.impactQ)
  const [impactH, setImpactH] = useState<ImpactScore | undefined>(initialRisk?.inherent?.impactH)
  const [impactS, setImpactS] = useState<ImpactScore | undefined>(initialRisk?.inherent?.impactS)
  const [impactE, setImpactE] = useState<ImpactScore | undefined>(initialRisk?.inherent?.impactE)

  const [isConfidential, setIsConfidential] = useState(initialRisk?.isConfidential ?? false)
  const [confidentialReason, setConfidentialReason] = useState(initialRisk?.confidentialReason ?? '')

  const [nextReviewDate, setNextReviewDate] = useState<Date | undefined>(
    initialRisk?.nextReviewDate ? new Date(initialRisk.nextReviewDate) : undefined
  )
  const [calOpen, setCalOpen] = useState(false)

  const [errors, setErrors] = useState<Record<string, string>>({})

  // ── Derived assessment ─────────────────────────────────────────────────────

  const overallImpact: ImpactScore | undefined = impactQ && impactH && impactS && impactE
    ? Math.max(impactQ, impactH, impactS, impactE) as ImpactScore
    : undefined

  const assessment = likelihood && impactQ && impactH && impactS && impactE
    ? buildAssessment(likelihood, impactQ, impactH, impactS, impactE)
    : undefined

  const cadence = assessment ? REVIEW_CADENCE_DEFAULTS[assessment.label] : undefined

  // Auto-populate review date on create when cadence first becomes available
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (mode === 'create' && cadence && !nextReviewDate) {
      const d = new Date()
      d.setDate(d.getDate() + cadence * 7)
      setNextReviewDate(d)
    }
  }, [cadence]) // eslint-disable-line react-hooks/exhaustive-deps
  /* eslint-enable react-hooks/set-state-in-effect */

  const eligibleOwners = allUsers.filter(u => ['expert', 'approver', 'admin'].includes(u.role))

  // ── Validation ─────────────────────────────────────────────────────────────

  function validate(): Record<string, string> {
    const errs: Record<string, string> = {}
    if (!title.trim()) errs.title = 'Required'
    if (!description.trim()) errs.description = 'Required'
    if (!category) errs.category = 'Required'
    if (!site) errs.site = 'Required'
    if (!ownerId) errs.ownerId = 'Required'
    if (!existingControls.trim()) errs.existingControls = 'Required'
    if (!likelihood) errs.likelihood = 'Select a likelihood level'
    if (!impactQ) errs.impactQ = 'Required'
    if (!impactH) errs.impactH = 'Required'
    if (!impactS) errs.impactS = 'Required'
    if (!impactE) errs.impactE = 'Required'
    if (isConfidential && !confidentialReason.trim()) errs.confidentialReason = 'Required when marking as confidential'
    return errs
  }

  // ── Submit ─────────────────────────────────────────────────────────────────

  function handleSave(desiredStatus: Risk['status']) {
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }

    const inherit = buildAssessment(likelihood!, impactQ!, impactH!, impactS!, impactE!)
    const reviewDate = nextReviewDate
      ? nextReviewDate.toISOString().split('T')[0]
      : new Date(Date.now() + REVIEW_CADENCE_DEFAULTS[inherit.label] * 7 * 86_400_000).toISOString().split('T')[0]

    if (mode === 'create') {
      const risk = addRisk({
        title, description,
        category: category as RiskCategory,
        site, area: area || undefined, process: process || undefined, project: project || undefined,
        ownerId, existingControls,
        inherent: inherit,
        isConfidential,
        confidentialReason: isConfidential ? confidentialReason : undefined,
        status: desiredStatus,
        raisedById: currentUser.id,
        reviewCadenceWeeks: REVIEW_CADENCE_DEFAULTS[inherit.label],
        nextReviewDate: reviewDate,
      })
      const msg = desiredStatus === 'draft' ? 'Risk saved as draft'
        : desiredStatus === 'active' ? 'Risk published'
          : 'Risk submitted for Approver review'
      toast.success(msg)
      onSuccess(risk)
    } else {
      updateRisk(initialRisk!.id!, {
        title, description,
        category: category as RiskCategory,
        site, area: area || undefined, process: process || undefined, project: project || undefined,
        ownerId, existingControls, inherent: inherit,
        isConfidential,
        confidentialReason: isConfidential ? confidentialReason : undefined,
        nextReviewDate: reviewDate,
      })
      toast.success('Risk updated')
      onSuccess({ ...initialRisk, id: initialRisk!.id! } as Risk)
    }
  }

  const canPublishDirect = assessment && !requiresPublishApproval(assessment.label)
  const needsApproval = assessment && requiresPublishApproval(assessment.label)

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{mode === 'create' ? 'New Risk' : 'Edit Risk'}</h1>
          {assessment && <div className="risk-form-assessment-chip"><RatingBadge label={assessment.label} score={assessment.score} /></div>}
        </div>
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
      </div>

      <div className="risk-form-stack">

        {/* ── Section A: Basic information ──────────────────────────────────── */}
        <div className="detail-section">
          <p className="form-section-title">Basic Information</p>
          <div className="form-grid">
            <div className="form-field form-field-full">
              <Label className="form-label">Title *</Label>
              <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Brief description of the risk…" />
              {errors.title && <p className="form-error">{errors.title}</p>}
            </div>

            <div className="form-field form-field-full">
              <Label className="form-label">Description *</Label>
              <Textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} placeholder="Detailed risk scenario…" />
              {errors.description && <p className="form-error">{errors.description}</p>}
            </div>

            <div className="form-field">
              <Label className="form-label">Category *</Label>
              <Select value={category} onValueChange={v => setCategory(v as RiskCategory)}>
                <SelectTrigger><SelectValue placeholder="Select category…" /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(CATEGORY_LABELS) as RiskCategory[]).map(c => (
                    <SelectItem key={c} value={c}>{CATEGORY_LABELS[c]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.category && <p className="form-error">{errors.category}</p>}
            </div>

            <div className="form-field">
              <Label className="form-label">Site *</Label>
              <Select value={site} onValueChange={setSite}>
                <SelectTrigger><SelectValue placeholder="Select site…" /></SelectTrigger>
                <SelectContent>
                  {['Main Site', 'Site B', 'Remote'].map(s => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.site && <p className="form-error">{errors.site}</p>}
            </div>

            <div className="form-field">
              <Label className="form-label">Area</Label>
              <Input value={area} onChange={e => setArea(e.target.value)} placeholder="e.g. CNC Workshop" />
            </div>

            <div className="form-field">
              <Label className="form-label">Process</Label>
              <Input value={process} onChange={e => setProcess(e.target.value)} placeholder="e.g. Painting" />
            </div>

            <div className="form-field">
              <Label className="form-label">Project</Label>
              <Input value={project} onChange={e => setProject(e.target.value)} placeholder="e.g. Project Alpha" />
            </div>

            <div className="form-field">
              <Label className="form-label">Risk Owner *</Label>
              <Select value={ownerId} onValueChange={setOwnerId}>
                <SelectTrigger><SelectValue placeholder="Select owner…" /></SelectTrigger>
                <SelectContent>
                  {eligibleOwners.map(u => (
                    <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.ownerId && <p className="form-error">{errors.ownerId}</p>}
            </div>

            <div className="form-field form-field-full">
              <Label className="form-label">Existing Controls *</Label>
              <Textarea value={existingControls} onChange={e => setExistingControls(e.target.value)} rows={3} placeholder="Describe current controls in place…" />
              {errors.existingControls && <p className="form-error">{errors.existingControls}</p>}
            </div>
          </div>
        </div>

        {/* ── Section B: Inherent assessment ───────────────────────────────── */}
        <div className="detail-section">
          <p className="form-section-title">Inherent Risk Assessment</p>
          <div className="risk-assessment-layout">
            <div>
              <p className="risk-assessment-subtitle">
                Impact by Dimension
              </p>
              <div className="risk-impact-grid">
                <ImpactSelect label="Quality (Q)" value={impactQ} onChange={setImpactQ} error={errors.impactQ} />
                <ImpactSelect label="Health & Safety (H)" value={impactH} onChange={setImpactH} error={errors.impactH} />
                <ImpactSelect label="Safety (S)" value={impactS} onChange={setImpactS} error={errors.impactS} />
                <ImpactSelect label="Environment (E)" value={impactE} onChange={setImpactE} error={errors.impactE} />
              </div>

              {overallImpact && (
                <p className="risk-impact-overall">
                  Overall impact: <strong>{overallImpact} — {IMPACT_LABELS[overallImpact]}</strong>
                </p>
              )}

              <p className="risk-assessment-subtitle risk-assessment-subtitle-tight">
                Likelihood
              </p>
              {errors.likelihood && <p className="form-error risk-likelihood-error">{errors.likelihood}</p>}
              <div className="risk-likelihood-row">
                {([1, 2, 3, 4, 5] as LikelihoodScore[]).map(l => (
                  <Button
                    key={l}
                    type="button"
                    variant="outline"
                    className={`likelihood-btn risk-likelihood-btn${likelihood === l ? ' likelihood-btn-selected' : ''}`}
                    onClick={() => setLikelihood(l)}
                  >
                    <div className="risk-likelihood-value">{l}</div>
                    <div className="risk-likelihood-label">{LIKELIHOOD_LABELS[l].split(' ')[0]}</div>
                  </Button>
                ))}
              </div>

              {assessment && (
                <div className="risk-assessment-result">
                  <span className="risk-assessment-result-label">Inherent Rating:</span>
                  <RatingBadge label={assessment.label} score={assessment.score} />
                  <span className="risk-assessment-result-score">({likelihood} × {overallImpact} = {assessment.score}/25)</span>
                </div>
              )}
            </div>

            <div>
              <p className="risk-assessment-subtitle">
                Risk Matrix
              </p>
              <div className="risk-matrix-wrap">
                <p className="risk-matrix-axis-label">
                  Impact →
                </p>
                <MatrixDisplay likelihood={likelihood} overallImpact={overallImpact} size={36} />
                <p className="risk-matrix-axis-label">
                  Likelihood ↑
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ── Residual note ─────────────────────────────────────────────────── */}
        <div className="risk-residual-note">
          <Info className="icon-sm risk-residual-note-icon" />
          <p className="risk-residual-note-text">
            Residual risk scoring is not required now. It will be mandatory before closing the risk.
          </p>
        </div>

        {/* ── Section D: Confidentiality ────────────────────────────────────── */}
        <div className="detail-section">
          <p className="form-section-title">Confidentiality</p>
          <div className={`risk-confidential-toggle${isConfidential ? ' risk-confidential-toggle-spaced' : ''}`}>
            <Switch checked={isConfidential} onCheckedChange={setIsConfidential} id="conf-switch" />
            <Label htmlFor="conf-switch" className="form-label risk-confidential-label">
              Mark as Confidential
            </Label>
          </div>
          {isConfidential && (
            <div className="form-field">
              <Label className="form-label">Reason *</Label>
              <Textarea value={confidentialReason} onChange={e => setConfidentialReason(e.target.value)} rows={2} placeholder="Why is this risk confidential?" />
              {errors.confidentialReason && <p className="form-error">{errors.confidentialReason}</p>}
              <p className="form-description">Visible only to Expert, Approver, and Admin roles.</p>
            </div>
          )}
        </div>

        {/* ── Section E: Review schedule ────────────────────────────────────── */}
        <div className="detail-section">
          <p className="form-section-title">Review Schedule</p>
          <div className="form-grid">
            <div className="form-field">
              <Label className="form-label">Review Cadence</Label>
              <p className={`risk-review-cadence${cadence ? ' risk-review-cadence-ready' : ''}`}>
                {cadence
                  ? `Every ${cadence} week${cadence !== 1 ? 's' : ''} (${assessment!.label.replace('_', ' ')} default)`
                  : 'Set rating above to auto-populate'}
              </p>
            </div>
            <div className="form-field">
              <Label className="form-label">Next Review Date</Label>
              <Popover open={calOpen} onOpenChange={setCalOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="form-date-trigger">
                    <CalendarIcon className="icon-sm" />
                    {nextReviewDate ? format(nextReviewDate, 'dd MMM yyyy') : 'Pick a date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="popover-calendar" align="start">
                  <Calendar mode="single" selected={nextReviewDate} onSelect={d => { setNextReviewDate(d); setCalOpen(false) }} captionLayout="dropdown" />
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </div>

        {/* ── Approval notice ───────────────────────────────────────────────── */}
        {needsApproval && (
          <div className="risk-approval-notice">
            This rating requires Approver approval before publishing. It will be saved and submitted for review.
          </div>
        )}

        {/* ── Actions ───────────────────────────────────────────────────────── */}
        <div className="form-actions">
          <Button variant="outline" onClick={onCancel}>Cancel</Button>
          {mode === 'create' ? (
            <>
              <Button variant="secondary" onClick={() => handleSave('draft')}>Save as Draft</Button>
              {canPublishDirect && <Button onClick={() => handleSave('active')}>Publish</Button>}
              {needsApproval && <Button onClick={() => handleSave('pending_publish_approval')}>Submit for Approval</Button>}
            </>
          ) : (
            <Button onClick={() => handleSave(initialRisk?.status ?? 'draft')}>Save Changes</Button>
          )}
        </div>

      </div>
    </div>
  )
}
