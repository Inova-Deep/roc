import { useState, useEffect } from 'react'
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { useApp } from '@/context/AppContext'
import { toast } from 'sonner'
import type { ContingencyPlan, TestMethod, TestResult } from '@/types'
import { TEST_METHOD_LABELS, TEST_RESULT_LABELS } from '@/types'

interface RecordTestDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    plan: ContingencyPlan
}

function today(): string {
    return new Date().toISOString().split('T')[0]
}

function uuid(): string {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 7)
}

export function RecordTestDialog({ open, onOpenChange, plan }: RecordTestDialogProps) {
    const { allUsers, currentUser, updateContingencyPlan } = useApp()

    const [testDate, setTestDate] = useState(today())
    const [method, setMethod] = useState<TestMethod | ''>('')
    const [result, setResult] = useState<TestResult | ''>('')
    const [evidenceNotes, setEvidenceNotes] = useState('')
    const [nextTestDue, setNextTestDue] = useState('')
    const [testedById, setTestedById] = useState(currentUser.id)

    const [showValidation, setShowValidation] = useState(false)

    // Pre-fill next test due based on frequency if we can guess, or just clear form
    /* eslint-disable react-hooks/set-state-in-effect */
    useEffect(() => {
        if (open) {
            setTestDate(today())
            setMethod(plan.testMethod || '')
            setResult('')
            setEvidenceNotes('')
            setTestedById(currentUser.id)

            // Auto-calculate next test due
            const d = new Date()
            if (plan.testFrequency === 'monthly') d.setMonth(d.getMonth() + 1)
            else if (plan.testFrequency === 'quarterly') d.setMonth(d.getMonth() + 3)
            else if (plan.testFrequency === 'bi_annually') d.setMonth(d.getMonth() + 6)
            else if (plan.testFrequency === 'annually') d.setFullYear(d.getFullYear() + 1)
            setNextTestDue(d.toISOString().split('T')[0])

            setShowValidation(false)
        }
    }, [open, plan, currentUser.id])
    /* eslint-enable react-hooks/set-state-in-effect */

    function handleSave() {
        if (!testDate || !method || !result || !evidenceNotes || !nextTestDue || !testedById) {
            setShowValidation(true)
            toast.error('Please fill in all required fields.')
            return
        }

        const newRecord = {
            id: `tr-${uuid()}`,
            testDate,
            method: method as TestMethod,
            result: result as TestResult,
            evidenceNotes,
            testedById,
            nextTestDue,
        }

        updateContingencyPlan(plan.id, {
            lastTestDate: testDate,
            testMethod: method as TestMethod,
            testResultEvidence: evidenceNotes,
            nextTestDue,
            testHistory: [newRecord, ...plan.testHistory], // Prepend to history so it's most recent first
        })

        toast.success(`Test recorded \u2014 ${plan.referenceNo} next test due ${new Date(nextTestDue).toLocaleDateString('en-GB')}`)
        onOpenChange(false)
    }

    function renderError(field: string | undefined | null, label: string) {
        if (showValidation && !field) {
            return <span className="form-error">{label} is required</span>
        }
        return null
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Record Test for {plan.referenceNo}</DialogTitle>
                </DialogHeader>

                <div className="form-grid">
                    <div className="form-field">
                        <label className="form-label">Test Date *</label>
                        <Input type="date" value={testDate} onChange={e => setTestDate(e.target.value)} />
                        {renderError(testDate, 'Test Date')}
                    </div>

                    <div className="form-field">
                        <label className="form-label">Tested By *</label>
                        <Select value={testedById} onValueChange={setTestedById}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select user" />
                            </SelectTrigger>
                            <SelectContent>
                                {allUsers.map(u => (
                                    <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {renderError(testedById, 'Tester')}
                    </div>

                    <div className="form-field">
                        <label className="form-label">Test Method *</label>
                        <Select value={method} onValueChange={v => setMethod(v as TestMethod)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select method" />
                            </SelectTrigger>
                            <SelectContent>
                                {(Object.keys(TEST_METHOD_LABELS) as TestMethod[]).map(m => (
                                    <SelectItem key={m} value={m}>{TEST_METHOD_LABELS[m]}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {renderError(method, 'Test Method')}
                    </div>

                    <div className="form-field">
                        <label className="form-label">Test Result *</label>
                        <Select value={result} onValueChange={v => setResult(v as TestResult)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select result" />
                            </SelectTrigger>
                            <SelectContent>
                                {(Object.keys(TEST_RESULT_LABELS) as TestResult[]).map(r => (
                                    <SelectItem key={r} value={r}>{TEST_RESULT_LABELS[r]}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {renderError(result, 'Test Result')}
                    </div>

                    <div className="form-field form-field-full">
                        <label className="form-label">Evidence / Notes *</label>
                        <p className="form-description">Describe what was actually done and observed during this test.</p>
                        <Textarea value={evidenceNotes} onChange={e => setEvidenceNotes(e.target.value)} />
                        {renderError(evidenceNotes, 'Evidence / Notes')}
                    </div>

                    <div className="form-field form-field-full">
                        <label className="form-label">Next Test Due *</label>
                        <p className="form-description">Set the date for the next required test.</p>
                        <Input type="date" value={nextTestDue} onChange={e => setNextTestDue(e.target.value)} />
                        {renderError(nextTestDue, 'Next Test Due')}
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleSave}>Record Test</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
