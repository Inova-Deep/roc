import { useState } from 'react'
import { format } from 'date-fns'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { useApp } from '@/context/AppContext'
import {
  TEST_METHOD_LABELS, TEST_RESULT_LABELS,
  type ContingencyPlan, type TestMethod, type TestResult,
} from '@/types'
import { toast } from 'sonner'

interface RecordTestDialogProps {
  plan: ContingencyPlan
  open: boolean
  onOpenChange: (open: boolean) => void
}

function today(): string {
  return new Date().toISOString().split('T')[0]
}

function newTestId(): string {
  return `cth-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
}

export function RecordTestDialog({ plan, open, onOpenChange }: RecordTestDialogProps) {
  const { updateContingencyPlan, currentUser, allUsers } = useApp()

  const [testDate, setTestDate] = useState(today())
  const [method, setMethod] = useState<TestMethod | ''>('')
  const [result, setResult] = useState<TestResult | ''>('')
  const [evidenceNotes, setEvidenceNotes] = useState('')
  const [nextTestDue, setNextTestDue] = useState('')
  const [testedById, setTestedById] = useState(currentUser.id)

  function handleClose() {
    setTestDate(today())
    setMethod('')
    setResult('')
    setEvidenceNotes('')
    setNextTestDue('')
    setTestedById(currentUser.id)
    onOpenChange(false)
  }

  function handleConfirm() {
    if (!method) { toast.error('Please select a test method.'); return }
    if (!result) { toast.error('Please select a test result.'); return }
    if (!evidenceNotes.trim()) { toast.error('Evidence / notes are required.'); return }
    if (!nextTestDue) { toast.error('Please set the next test due date.'); return }

    const newRecord = {
      id: newTestId(),
      testDate,
      method: method as TestMethod,
      result: result as TestResult,
      evidenceNotes: evidenceNotes.trim(),
      testedById,
      nextTestDue,
    }

    updateContingencyPlan(plan.id, {
      lastTestDate: testDate,
      testMethod: method as TestMethod,
      testResultEvidence: evidenceNotes.trim(),
      nextTestDue,
      testHistory: [...plan.testHistory, newRecord],
    })

    toast.success(`Test recorded — ${plan.referenceNo} next test due ${format(new Date(nextTestDue), 'dd MMM yyyy')}.`)
    handleClose()
  }

  return (
    <Dialog open={open} onOpenChange={open => { if (!open) handleClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record Test — {plan.referenceNo}</DialogTitle>
        </DialogHeader>

        <div className="contingency-form-fields">
          <div className="form-field">
            <Label className="form-label" htmlFor="test-date">Test Date</Label>
            <Input
              id="test-date"
              type="date"
              value={testDate}
              onChange={e => setTestDate(e.target.value)}
            />
          </div>

          <div className="form-field">
            <Label className="form-label" htmlFor="test-method">Test Method</Label>
            <Select value={method} onValueChange={v => setMethod(v as TestMethod)}>
              <SelectTrigger id="test-method">
                <SelectValue placeholder="Select method…" />
              </SelectTrigger>
              <SelectContent>
                {(Object.entries(TEST_METHOD_LABELS) as [TestMethod, string][]).map(([key, label]) => (
                  <SelectItem key={key} value={key}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="form-field">
            <Label className="form-label" htmlFor="test-result">Test Result</Label>
            <Select value={result} onValueChange={v => setResult(v as TestResult)}>
              <SelectTrigger id="test-result">
                <SelectValue placeholder="Select result…" />
              </SelectTrigger>
              <SelectContent>
                {(Object.entries(TEST_RESULT_LABELS) as [TestResult, string][]).map(([key, label]) => (
                  <SelectItem key={key} value={key}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="form-field">
            <Label className="form-label" htmlFor="test-evidence">Evidence / Notes</Label>
            <Textarea
              id="test-evidence"
              value={evidenceNotes}
              onChange={e => setEvidenceNotes(e.target.value)}
              placeholder="Describe what was done, observed, and any findings or actions arising."
              rows={4}
            />
          </div>

          <div className="form-field">
            <Label className="form-label" htmlFor="test-next">Next Test Due</Label>
            <Input
              id="test-next"
              type="date"
              value={nextTestDue}
              onChange={e => setNextTestDue(e.target.value)}
            />
          </div>

          <div className="form-field">
            <Label className="form-label" htmlFor="test-tester">Tested By</Label>
            <Select value={testedById} onValueChange={setTestedById}>
              <SelectTrigger id="test-tester">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {allUsers.map(u => (
                  <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>Cancel</Button>
          <Button onClick={handleConfirm}>Record Test</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
