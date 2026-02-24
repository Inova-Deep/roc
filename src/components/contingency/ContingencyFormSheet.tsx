import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter,
} from '@/components/ui/sheet'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { useApp } from '@/context/AppContext'
import {
  TEST_FREQUENCY_LABELS, TEST_METHOD_LABELS,
  type TestFrequency, type TestMethod,
} from '@/types'
import { toast } from 'sonner'

interface ContingencyFormSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  planId?: string   // if provided, edit mode
}

function today(): string {
  return new Date().toISOString().split('T')[0]
}

export function ContingencyFormSheet({ open, onOpenChange, planId }: ContingencyFormSheetProps) {
  const { addContingencyPlan, updateContingencyPlan, getContingencyPlan, currentUser, allUsers, navigate } = useApp()

  const isEditing = Boolean(planId)
  const plan = planId ? getContingencyPlan(planId) : undefined

  const [criticalActivity, setCriticalActivity] = useState('')
  const [scenario, setScenario] = useState('')
  const [ownerId, setOwnerId] = useState(currentUser.id)
  const [actionsToReduceEffect, setActionsToReduceEffect] = useState('')
  const [responsibilities, setResponsibilities] = useState('')
  const [communications, setCommunications] = useState('')
  const [temporaryQualityControls, setTemporaryQualityControls] = useState('')
  const [recoveryRestartCriteria, setRecoveryRestartCriteria] = useState('')
  const [testFrequency, setTestFrequency] = useState<TestFrequency | ''>('')
  const [nextTestDue, setNextTestDue] = useState('')
  const [testMethod, setTestMethod] = useState<TestMethod | ''>('')
  const [planLocationLink, setPlanLocationLink] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (open && plan) {
      setCriticalActivity(plan.criticalActivity)
      setScenario(plan.scenario)
      setOwnerId(plan.ownerId)
      setActionsToReduceEffect(plan.actionsToReduceEffect)
      setResponsibilities(plan.responsibilities)
      setCommunications(plan.communications)
      setTemporaryQualityControls(plan.temporaryQualityControls)
      setRecoveryRestartCriteria(plan.recoveryRestartCriteria)
      setTestFrequency(plan.testFrequency)
      setNextTestDue(plan.nextTestDue)
      setTestMethod(plan.testMethod ?? '')
      setPlanLocationLink(plan.planLocationLink ?? '')
      setNotes(plan.notes ?? '')
    } else if (open && !plan) {
      setCriticalActivity('')
      setScenario('')
      setOwnerId(currentUser.id)
      setActionsToReduceEffect('')
      setResponsibilities('')
      setCommunications('')
      setTemporaryQualityControls('')
      setRecoveryRestartCriteria('')
      setTestFrequency('')
      setNextTestDue('')
      setTestMethod('')
      setPlanLocationLink('')
      setNotes('')
    }
  }, [open, plan, currentUser.id])

  function handleSubmit() {
    if (!criticalActivity.trim()) { toast.error('Critical Activity is required.'); return }
    if (!scenario.trim()) { toast.error('Scenario / Trigger is required.'); return }
    if (!ownerId) { toast.error('Plan Owner is required.'); return }
    if (!testFrequency) { toast.error('Test Frequency is required.'); return }
    if (!nextTestDue) { toast.error('Next Test Due is required.'); return }

    const fields = {
      criticalActivity: criticalActivity.trim(),
      scenario: scenario.trim(),
      ownerId,
      actionsToReduceEffect: actionsToReduceEffect.trim(),
      responsibilities: responsibilities.trim(),
      communications: communications.trim(),
      temporaryQualityControls: temporaryQualityControls.trim(),
      recoveryRestartCriteria: recoveryRestartCriteria.trim(),
      testFrequency: testFrequency as TestFrequency,
      nextTestDue,
      testMethod: testMethod ? testMethod as TestMethod : undefined,
      planLocationLink: planLocationLink.trim() || undefined,
      notes: notes.trim() || undefined,
      status: plan?.status ?? 'draft' as const,
      raisedById: plan?.raisedById ?? currentUser.id,
      lastModifiedDate: today(),
    }

    if (isEditing && planId) {
      updateContingencyPlan(planId, fields)
      toast.success('Contingency plan updated.')
      onOpenChange(false)
    } else {
      const newPlan = addContingencyPlan(fields)
      toast.success('Contingency plan created.')
      onOpenChange(false)
      navigate({ page: 'contingency-detail', contingencyId: newPlan.id })
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="contingency-form-sheet" side="right">
        <SheetHeader>
          <SheetTitle>{isEditing ? `Edit ${plan?.referenceNo ?? ''}` : 'New Contingency Plan'}</SheetTitle>
        </SheetHeader>

        <div className="contingency-form-body">
          <p className="contingency-form-section-label">Plan Identification</p>

          <div className="form-field">
            <Label className="form-label" htmlFor="cp-activity">Critical Activity</Label>
            <Input
              id="cp-activity"
              value={criticalActivity}
              onChange={e => setCriticalActivity(e.target.value)}
              placeholder="e.g. CNC Machining Capacity, Critical Supplier"
            />
          </div>

          <div className="form-field">
            <Label className="form-label" htmlFor="cp-scenario">Scenario / Trigger</Label>
            <Textarea
              id="cp-scenario"
              value={scenario}
              onChange={e => setScenario(e.target.value)}
              placeholder="Describe the condition or event that initiates this contingency response."
              rows={3}
            />
          </div>

          <div className="form-field">
            <Label className="form-label" htmlFor="cp-owner">Plan Owner</Label>
            <Select value={ownerId} onValueChange={setOwnerId}>
              <SelectTrigger id="cp-owner">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {allUsers.map(u => (
                  <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Separator />
          <p className="contingency-form-section-label">Response</p>

          <div className="form-field">
            <Label className="form-label" htmlFor="cp-actions">Actions to Reduce Effect</Label>
            <Textarea
              id="cp-actions"
              value={actionsToReduceEffect}
              onChange={e => setActionsToReduceEffect(e.target.value)}
              placeholder="Numbered or bulleted steps to take when this scenario occurs."
              rows={4}
            />
          </div>

          <div className="form-field">
            <Label className="form-label" htmlFor="cp-responsibilities">Responsibilities / Authorities</Label>
            <Textarea
              id="cp-responsibilities"
              value={responsibilities}
              onChange={e => setResponsibilities(e.target.value)}
              placeholder="Who is responsible for each action and who has authority to escalate."
              rows={3}
            />
          </div>

          <div className="form-field">
            <Label className="form-label" htmlFor="cp-comms">Internal &amp; External Communication</Label>
            <Textarea
              id="cp-comms"
              value={communications}
              onChange={e => setCommunications(e.target.value)}
              placeholder="Who to notify internally and externally, and when."
              rows={3}
            />
          </div>

          <div className="form-field">
            <Label className="form-label" htmlFor="cp-tqc">Temporary Quality Controls</Label>
            <Textarea
              id="cp-tqc"
              value={temporaryQualityControls}
              onChange={e => setTemporaryQualityControls(e.target.value)}
              placeholder="Additional controls to maintain conformity during contingency operations."
              rows={3}
            />
          </div>

          <div className="form-field">
            <Label className="form-label" htmlFor="cp-recovery">Recovery / Restart Criteria</Label>
            <Textarea
              id="cp-recovery"
              value={recoveryRestartCriteria}
              onChange={e => setRecoveryRestartCriteria(e.target.value)}
              placeholder="Conditions that must be met before returning to normal operations."
              rows={3}
            />
          </div>

          <Separator />
          <p className="contingency-form-section-label">Testing</p>

          <div className="form-field">
            <Label className="form-label" htmlFor="cp-frequency">Test Frequency</Label>
            <Select value={testFrequency} onValueChange={v => setTestFrequency(v as TestFrequency)}>
              <SelectTrigger id="cp-frequency">
                <SelectValue placeholder="Select frequency…" />
              </SelectTrigger>
              <SelectContent>
                {(Object.entries(TEST_FREQUENCY_LABELS) as [TestFrequency, string][]).map(([key, label]) => (
                  <SelectItem key={key} value={key}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="form-field">
            <Label className="form-label" htmlFor="cp-next-test">Next Test Due</Label>
            <Input
              id="cp-next-test"
              type="date"
              value={nextTestDue}
              onChange={e => setNextTestDue(e.target.value)}
            />
          </div>

          <div className="form-field">
            <Label className="form-label" htmlFor="cp-method">Test Method (optional)</Label>
            <Select value={testMethod} onValueChange={v => setTestMethod(v as TestMethod)}>
              <SelectTrigger id="cp-method">
                <SelectValue placeholder="Select method…" />
              </SelectTrigger>
              <SelectContent>
                {(Object.entries(TEST_METHOD_LABELS) as [TestMethod, string][]).map(([key, label]) => (
                  <SelectItem key={key} value={key}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Separator />
          <p className="contingency-form-section-label">Other</p>

          <div className="form-field">
            <Label className="form-label" htmlFor="cp-location">Plan Location / Link (optional)</Label>
            <Input
              id="cp-location"
              value={planLocationLink}
              onChange={e => setPlanLocationLink(e.target.value)}
              placeholder="File path or URL to the full plan document"
            />
          </div>

          <div className="form-field">
            <Label className="form-label" htmlFor="cp-notes">Notes (optional)</Label>
            <Textarea
              id="cp-notes"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Additional notes or context."
              rows={2}
            />
          </div>
        </div>

        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit}>{isEditing ? 'Save Changes' : 'Create Plan'}</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
