import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { CalendarIcon } from 'lucide-react'
import {
  Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import { useApp } from '@/context/AppContext'
import {
  BENEFIT_LABELS,
  FEASIBILITY_LABELS,
  buildOpportunity,
  type BenefitScore,
  type FeasibilityScore,
} from '@/types'
import { CategoryBadge } from '@/components/opportunity/CategoryBadge'
import { toast } from 'sonner'

interface OpportunityFormSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  oppId?: string
  onSaved?: (opportunityId: string) => void
}

export function OpportunityFormSheet({ open, onOpenChange, oppId, onSaved }: OpportunityFormSheetProps) {
  const { opportunities, allUsers, currentUser, addOpportunity, updateOpportunity, navigate } = useApp()

  const isNew = !oppId || oppId === 'new'
  const opportunity = isNew ? undefined : opportunities.find(o => o.id === oppId)

  const [description, setDescription] = useState('')
  const [processFunction, setProcessFunction] = useState('')
  const [feasibility, setFeasibility] = useState<FeasibilityScore | undefined>(undefined)
  const [benefit, setBenefit] = useState<BenefitScore | undefined>(undefined)
  const [ownerId, setOwnerId] = useState(currentUser.id)
  const [targetDueDate, setTargetDueDate] = useState<Date | undefined>(undefined)
  const [targetDueDateOpen, setTargetDueDateOpen] = useState(false)
  const [implementationPlan, setImplementationPlan] = useState('')
  const [requiresMOC, setRequiresMOC] = useState(false)
  const [mocRef, setMocRef] = useState('')
  const [notes, setNotes] = useState('')
  const [showValidation, setShowValidation] = useState(false)

  const scoreData = feasibility && benefit ? buildOpportunity(feasibility, benefit) : undefined
  const requiresMediumControls = scoreData ? scoreData.category !== 'low' : false

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!open) return

    if (opportunity) {
      setDescription(opportunity.description)
      setProcessFunction(opportunity.processFunction)
      setFeasibility(opportunity.feasibility)
      setBenefit(opportunity.benefit)
      setOwnerId(opportunity.ownerId)
      setTargetDueDate(opportunity.targetDueDate ? new Date(opportunity.targetDueDate) : undefined)
      setImplementationPlan(opportunity.implementationPlan ?? '')
      setRequiresMOC(opportunity.requiresMOC)
      setMocRef(opportunity.mocRef ?? '')
      setNotes(opportunity.notes ?? '')
      setShowValidation(false)
      return
    }

    setDescription('')
    setProcessFunction('')
    setFeasibility(undefined)
    setBenefit(undefined)
    setOwnerId(currentUser.id)
    setTargetDueDate(undefined)
    setImplementationPlan('')
    setRequiresMOC(false)
    setMocRef('')
    setNotes('')
    setShowValidation(false)
  }, [open, opportunity, currentUser.id])
  /* eslint-enable react-hooks/set-state-in-effect */

  function fieldError(condition: boolean, message: string) {
    if (!showValidation || !condition) return null
    return <span className="form-error">{message}</span>
  }

  function handleSave() {
    const hasBaseErrors = !description.trim() || !processFunction.trim() || !feasibility || !benefit || !ownerId
    const hasMediumErrors = requiresMediumControls && (!targetDueDate || !implementationPlan.trim())

    if (hasBaseErrors || hasMediumErrors) {
      setShowValidation(true)
      toast.error('Please complete all required fields.')
      return
    }

    const payload = {
      description,
      processFunction,
      feasibility: feasibility as FeasibilityScore,
      benefit: benefit as BenefitScore,
      ownerId,
      targetDueDate: targetDueDate ? format(targetDueDate, 'yyyy-MM-dd') : undefined,
      implementationPlan: implementationPlan.trim() || undefined,
      requiresMOC,
      mocRef: mocRef.trim() || undefined,
      notes: notes.trim() || undefined,
    }

    if (isNew) {
      const created = addOpportunity({
        ...payload,
        dateIdentified: format(new Date(), 'yyyy-MM-dd'),
        status: 'draft',
        raisedById: currentUser.id,
      })
      toast.success('Opportunity created')
      onOpenChange(false)
      if (onSaved) {
        onSaved(created.id)
      } else {
        navigate({ page: 'opportunity-detail', opportunityId: created.id })
      }
      return
    }

    if (!opportunity) {
      toast.error('Opportunity not found')
      return
    }

    updateOpportunity(opportunity.id, payload)
    toast.success('Opportunity updated')
    onOpenChange(false)
    if (onSaved) {
      onSaved(opportunity.id)
    } else {
      navigate({ page: 'opportunity-detail', opportunityId: opportunity.id })
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="sheet-panel">
        <SheetHeader className="sheet-header">
          <SheetTitle>{isNew ? 'New Opportunity' : 'Edit Opportunity'}</SheetTitle>
        </SheetHeader>

        <div className="sheet-body sheet-body-spaced">
          <div className="form-section">
            <h3 className="form-section-title">Core Details</h3>
            <div className="form-grid">
              <div className="form-field form-field-full">
                <Label className="form-label" htmlFor="opp-description">Description *</Label>
                <Textarea
                  id="opp-description"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Describe the opportunity and expected improvement."
                />
                {fieldError(!description.trim(), 'Description is required.')}
              </div>

              <div className="form-field form-field-full">
                <Label className="form-label" htmlFor="opp-process">Process / Function *</Label>
                <Input
                  id="opp-process"
                  value={processFunction}
                  onChange={e => setProcessFunction(e.target.value)}
                  placeholder="e.g. Machining / Quality / Procurement"
                />
                {fieldError(!processFunction.trim(), 'Process / Function is required.')}
              </div>

              <div className="form-field">
                <Label className="form-label" htmlFor="opp-owner">Owner *</Label>
                <Select value={ownerId} onValueChange={setOwnerId}>
                  <SelectTrigger id="opp-owner">
                    <SelectValue placeholder="Select owner" />
                  </SelectTrigger>
                  <SelectContent>
                    {allUsers.map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldError(!ownerId, 'Owner is required.')}
              </div>
            </div>
          </div>

          <div className="form-section">
            <h3 className="form-section-title">Scoring</h3>

            <div className="form-field">
              <Label className="form-label">Feasibility (F) *</Label>
              <div className="opportunity-score-row">
                {(Object.keys(FEASIBILITY_LABELS).map(Number) as FeasibilityScore[]).map(value => (
                  <Button
                    key={`f-${value}`}
                    type="button"
                    variant="outline"
                    className={`opportunity-score-btn${feasibility === value ? ' opportunity-score-btn-selected' : ''}`}
                    onClick={() => setFeasibility(value)}
                  >
                    <span className="opportunity-score-number">{value}</span>
                    <span className="opportunity-score-text">{FEASIBILITY_LABELS[value]}</span>
                  </Button>
                ))}
              </div>
              {fieldError(!feasibility, 'Feasibility is required.')}
            </div>

            <div className="form-field">
              <Label className="form-label">Benefit (B) *</Label>
              <div className="opportunity-score-row">
                {(Object.keys(BENEFIT_LABELS).map(Number) as BenefitScore[]).map(value => (
                  <Button
                    key={`b-${value}`}
                    type="button"
                    variant="outline"
                    className={`opportunity-score-btn${benefit === value ? ' opportunity-score-btn-selected' : ''}`}
                    onClick={() => setBenefit(value)}
                  >
                    <span className="opportunity-score-number">{value}</span>
                    <span className="opportunity-score-text">{BENEFIT_LABELS[value]}</span>
                  </Button>
                ))}
              </div>
              {fieldError(!benefit, 'Benefit is required.')}
            </div>

            <div className="opportunity-score-preview">
              {scoreData ? (
                <>
                  <p className="opportunity-score-preview-value">Score: {scoreData.score} (F×B)</p>
                  <CategoryBadge category={scoreData.category} score={scoreData.score} />
                </>
              ) : (
                <p className="opportunity-score-preview-empty">Select F and B to calculate score.</p>
              )}
            </div>
          </div>

          <div className="form-section">
            <h3 className="form-section-title">Implementation</h3>
            <div className="form-grid">
              <div className="form-field">
                <Label className="form-label">Target Due Date {requiresMediumControls ? '*' : ''}</Label>
                <Popover open={targetDueDateOpen} onOpenChange={setTargetDueDateOpen}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="form-date-trigger">
                      <CalendarIcon className="icon-sm" />
                      {targetDueDate ? format(targetDueDate, 'dd MMM yyyy') : 'Select target due date'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="popover-calendar" align="start">
                    <Calendar
                      mode="single"
                      selected={targetDueDate}
                      onSelect={(date) => {
                        setTargetDueDate(date)
                        setTargetDueDateOpen(false)
                      }}
                      captionLayout="dropdown"
                    />
                  </PopoverContent>
                </Popover>
                {requiresMediumControls && fieldError(!targetDueDate, 'Target due date is required for Medium/High.')}
              </div>

              <div className="form-field form-field-full">
                <Label className="form-label" htmlFor="opp-implementation">
                  Implementation Plan {requiresMediumControls ? '*' : ''}
                </Label>
                <Textarea
                  id="opp-implementation"
                  value={implementationPlan}
                  onChange={e => setImplementationPlan(e.target.value)}
                  placeholder="Define implementation actions, milestones, and evidence approach."
                />
                {requiresMediumControls && fieldError(!implementationPlan.trim(), 'Implementation plan is required for Medium/High.')}
              </div>
            </div>
          </div>

          <div className="form-section">
            <h3 className="form-section-title">Assurance</h3>
            <div className="form-grid">
              <div className="form-field form-field-full">
                <Label htmlFor="opp-requires-moc" className="form-label opportunity-checkbox-label">
                  <Checkbox
                    id="opp-requires-moc"
                    checked={requiresMOC}
                    onCheckedChange={(checked) => setRequiresMOC(Boolean(checked))}
                  />
                  Requires MOC?
                </Label>
              </div>

              {requiresMOC && (
                <div className="form-field">
                  <Label className="form-label" htmlFor="opp-moc-ref">MOC Ref</Label>
                  <Input
                    id="opp-moc-ref"
                    value={mocRef}
                    onChange={e => setMocRef(e.target.value)}
                    placeholder="e.g. MOC-2026-011"
                  />
                </div>
              )}

              <div className="form-field form-field-full">
                <Label className="form-label" htmlFor="opp-notes">Notes</Label>
                <Textarea
                  id="opp-notes"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Any additional context or constraints."
                />
              </div>
            </div>
          </div>
        </div>

        <SheetFooter className="sheet-footer">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave}>{isNew ? 'Save Opportunity' : 'Save Changes'}</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
