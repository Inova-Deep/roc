import { useState, useEffect } from 'react'
import {
    Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { useApp } from '@/context/AppContext'
import { toast } from 'sonner'
import type { TestFrequency, TestMethod } from '@/types'
import { TEST_FREQUENCY_LABELS, TEST_METHOD_LABELS } from '@/types'

interface ContingencyFormSheetProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    planId?: string // 'new' or existing id
}

export function ContingencyFormSheet({ open, onOpenChange, planId }: ContingencyFormSheetProps) {
    const { allUsers, currentUser, contingencyPlans, addContingencyPlan, updateContingencyPlan } = useApp()
    const isNew = planId === 'new'
    const plan = isNew ? undefined : contingencyPlans.find(p => p.id === planId)

    // Form State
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
    const [testMethod, setTestMethod] = useState<TestMethod | 'unselected'>('unselected')

    const [planLocationLink, setPlanLocationLink] = useState('')
    const [notes, setNotes] = useState('')

    // Reset form when opened with a plan
    /* eslint-disable react-hooks/set-state-in-effect */
    useEffect(() => {
        if (open) {
            if (plan) {
                setCriticalActivity(plan.criticalActivity)
                setScenario(plan.scenario)
                setOwnerId(plan.ownerId)
                setActionsToReduceEffect(plan.actionsToReduceEffect)
                setResponsibilities(plan.responsibilities)
                setCommunications(plan.communications)
                setTemporaryQualityControls(plan.temporaryQualityControls)
                setRecoveryRestartCriteria(plan.recoveryRestartCriteria)
                setTestFrequency(plan.testFrequency)
                setNextTestDue(plan.nextTestDue || '')
                setTestMethod(plan.testMethod || 'unselected')
                setPlanLocationLink(plan.planLocationLink || '')
                setNotes(plan.notes || '')
            } else {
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
                setTestMethod('unselected')
                setPlanLocationLink('')
                setNotes('')
            }
        }
    }, [open, plan, currentUser.id])
    /* eslint-enable react-hooks/set-state-in-effect */

    // Validation
    const [showValidation, setShowValidation] = useState(false)

    function handleSave() {
        if (!criticalActivity || !scenario || !ownerId || !actionsToReduceEffect || !responsibilities || !communications || !temporaryQualityControls || !recoveryRestartCriteria || !testFrequency || !nextTestDue) {
            setShowValidation(true)
            toast.error('Please fill in all required fields.')
            return
        }

        const payload = {
            criticalActivity,
            scenario,
            ownerId,
            status: plan?.status || 'draft',
            actionsToReduceEffect,
            responsibilities,
            communications,
            temporaryQualityControls,
            recoveryRestartCriteria,
            planLocationLink,
            testFrequency: testFrequency as TestFrequency,
            testMethod: testMethod === 'unselected' ? undefined : testMethod,
            nextTestDue,
            notes,
        } as const

        if (isNew) {
            addContingencyPlan({
                ...payload,
                raisedById: currentUser.id,
            })
            toast.success('Contingency plan created')
        } else if (plan) {
            updateContingencyPlan(plan.id, payload)
            toast.success('Contingency plan updated')
        }

        onOpenChange(false)
    }

    function renderError(field: string | undefined | null, label: string) {
        if (showValidation && !field) {
            return <span className="form-error">{label} is required</span>
        }
        return null
    }

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent side="right" className="sheet-panel">
                <SheetHeader style={{ padding: 'var(--space-lg)', borderBottom: 'var(--border-subtle)' }}>
                    <SheetTitle>{isNew ? 'New Contingency Plan' : 'Edit Contingency Plan'}</SheetTitle>
                </SheetHeader>

                <div className="sheet-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xl)' }}>

                    {/* Plan Identification */}
                    <div className="form-section">
                        <h3 className="form-section-title">Plan Identification</h3>
                        <div className="form-grid">
                            <div className="form-field form-field-full">
                                <label className="form-label">Critical Activity *</label>
                                <Input value={criticalActivity} onChange={e => setCriticalActivity(e.target.value)} />
                                {renderError(criticalActivity, 'Critical Activity')}
                            </div>

                            <div className="form-field form-field-full">
                                <label className="form-label">Scenario / Trigger *</label>
                                <Textarea value={scenario} onChange={e => setScenario(e.target.value)} />
                                {renderError(scenario, 'Scenario / Trigger')}
                            </div>

                            <div className="form-field">
                                <label className="form-label">Plan Owner *</label>
                                <Select value={ownerId} onValueChange={setOwnerId}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select an owner" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {allUsers.map(u => (
                                            <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {renderError(ownerId, 'Plan Owner')}
                            </div>
                        </div>
                    </div>

                    {/* Response */}
                    <div className="form-section">
                        <h3 className="form-section-title">Response Requirements</h3>
                        <div className="form-grid">
                            <div className="form-field form-field-full">
                                <label className="form-label">Actions to reduce effect *</label>
                                <Textarea value={actionsToReduceEffect} onChange={e => setActionsToReduceEffect(e.target.value)} />
                                {renderError(actionsToReduceEffect, 'Actions')}
                            </div>

                            <div className="form-field form-field-full">
                                <label className="form-label">Responsibilities / Authorities *</label>
                                <Textarea value={responsibilities} onChange={e => setResponsibilities(e.target.value)} />
                                {renderError(responsibilities, 'Responsibilities')}
                            </div>

                            <div className="form-field form-field-full">
                                <label className="form-label">Internal & External Communication *</label>
                                <Textarea value={communications} onChange={e => setCommunications(e.target.value)} />
                                {renderError(communications, 'Communications')}
                            </div>

                            <div className="form-field form-field-full">
                                <label className="form-label">Temporary Quality Controls *</label>
                                <Textarea value={temporaryQualityControls} onChange={e => setTemporaryQualityControls(e.target.value)} />
                                {renderError(temporaryQualityControls, 'Temporary Quality Controls')}
                            </div>

                            <div className="form-field form-field-full">
                                <label className="form-label">Recovery / Restart Criteria *</label>
                                <Textarea value={recoveryRestartCriteria} onChange={e => setRecoveryRestartCriteria(e.target.value)} />
                                {renderError(recoveryRestartCriteria, 'Recovery / Restart Criteria')}
                            </div>
                        </div>
                    </div>

                    {/* Testing */}
                    <div className="form-section">
                        <h3 className="form-section-title">Testing & Verification</h3>
                        <div className="form-grid">
                            <div className="form-field">
                                <label className="form-label">Test Frequency *</label>
                                <Select value={testFrequency} onValueChange={v => setTestFrequency(v as TestFrequency)}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select frequency" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {(Object.keys(TEST_FREQUENCY_LABELS) as TestFrequency[]).map(f => (
                                            <SelectItem key={f} value={f}>{TEST_FREQUENCY_LABELS[f]}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {renderError(testFrequency, 'Test Frequency')}
                            </div>

                            <div className="form-field">
                                <label className="form-label">Next Test Due *</label>
                                <Input type="date" value={nextTestDue} onChange={e => setNextTestDue(e.target.value)} />
                                {renderError(nextTestDue, 'Next Test Due')}
                            </div>

                            <div className="form-field form-field-full">
                                <label className="form-label">Test Method (Optional)</label>
                                <Select value={testMethod} onValueChange={v => setTestMethod(v as TestMethod | 'unselected')}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select general test method" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="unselected">Unselected</SelectItem>
                                        {(Object.keys(TEST_METHOD_LABELS) as TestMethod[]).map(m => (
                                            <SelectItem key={m} value={m}>{TEST_METHOD_LABELS[m]}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>

                    {/* Other */}
                    <div className="form-section">
                        <h3 className="form-section-title">Other Information</h3>
                        <div className="form-grid">
                            <div className="form-field form-field-full">
                                <label className="form-label">Plan Location / Link (Optional)</label>
                                <p className="form-description">Where to find the full plan document if applicable.</p>
                                <Input value={planLocationLink} onChange={e => setPlanLocationLink(e.target.value)} />
                            </div>

                            <div className="form-field form-field-full">
                                <label className="form-label">Notes (Optional)</label>
                                <Textarea value={notes} onChange={e => setNotes(e.target.value)} />
                            </div>
                        </div>
                    </div>

                </div>

                <SheetFooter className="sheet-footer">
                    <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleSave}>Save {isNew ? 'New Plan' : 'Changes'}</Button>
                </SheetFooter>
            </SheetContent>
        </Sheet>
    )
}
