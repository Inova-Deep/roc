import { useState } from 'react'
import { AlertTriangle, History } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useApp } from '@/context/AppContext'
import { ContingencyStatusBadge } from '@/components/contingency/ContingencyStatusBadge'
import { TestResultBadge } from '@/components/contingency/TestResultBadge'
import { ContingencyFormSheet } from '@/components/contingency/ContingencyFormSheet'
import { RecordTestDialog } from '@/components/contingency/RecordTestDialog'
import {
    isTestOverdue,
    TEST_FREQUENCY_LABELS,
    TEST_METHOD_LABELS
} from '@/types'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import { Separator } from '@/components/ui/separator'

function formatDate(dateStr?: string): string {
    if (!dateStr) return '—'
    return new Date(dateStr).toLocaleDateString('en-GB')
}

export function ContingencyDetail({ planId }: { planId: string }) {
    const { navigate, allUsers, currentUser, contingencyPlans, updateContingencyPlan } = useApp()
    const plan = contingencyPlans.find(p => p.id === planId)

    const [activeTab, setActiveTab] = useState<'details' | 'tests' | 'lifecycle'>('details')
    const [sheetOpen, setSheetOpen] = useState(false)
    const [testDialogOpen, setTestDialogOpen] = useState(false)

    if (!plan) return <div className="page-header"><h1 className="page-title">Plan Note Found</h1></div>

    const isExpertAdmin = currentUser.role === 'expert' || currentUser.role === 'admin'
    const overdue = isTestOverdue(plan)

    // Status transitions
    function activatePlan() {
        if (!plan) return
        const isValid =
            plan.criticalActivity && plan.scenario && plan.ownerId &&
            plan.actionsToReduceEffect && plan.responsibilities && plan.communications &&
            plan.temporaryQualityControls && plan.recoveryRestartCriteria &&
            plan.testFrequency && plan.nextTestDue

        if (!isValid) {
            toast.error('Cannot activate: Missing required fields. Please edit the plan.')
            return
        }

        updateContingencyPlan(plan.id, { status: 'active' })
        toast.success('Plan activated')
    }

    return (
        <div>
            <div className="page-header">
                <div>
                    <div className="table-user">
                        <h1 className="page-title">{plan.referenceNo}</h1>
                        <ContingencyStatusBadge status={plan.status} />
                    </div>
                    <p className="page-subtitle">
                        {plan.criticalActivity}
                    </p>
                </div>
                <div className="page-header-actions">
                    <Button variant="outline" onClick={() => navigate({ page: 'contingency-register' })}>
                        Back to Register
                    </Button>
                    {(isExpertAdmin && (plan.status === 'active' || plan.status === 'monitoring')) && (
                        <Button onClick={() => setTestDialogOpen(true)}>Record Test</Button>
                    )}
                </div>
            </div>

            <div className="detail-layout">
                <div className="detail-main">
                    <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'details' | 'tests' | 'lifecycle')}>
                        <TabsList>
                            <TabsTrigger value="details">Plan Details</TabsTrigger>
                            <TabsTrigger value="tests">Tests & Evidence</TabsTrigger>
                            <TabsTrigger value="lifecycle">Lifecycle</TabsTrigger>
                        </TabsList>

                        <TabsContent value="details">
                            <div className="detail-section">
                                <h3 className="detail-section-title">Contingency Plan Strategy</h3>
                                <div className="detail-field">
                                    <span className="detail-field-label">Scenario / Trigger</span>
                                    <span className="detail-field-value">{plan.scenario}</span>
                                </div>
                                <Separator />
                                <div className="detail-field">
                                    <span className="detail-field-label">Actions to reduce effect</span>
                                    <span className="detail-field-value">{plan.actionsToReduceEffect}</span>
                                </div>
                                <div className="detail-field">
                                    <span className="detail-field-label">Responsibilities / Authorities</span>
                                    <span className="detail-field-value">{plan.responsibilities}</span>
                                </div>
                                <div className="detail-field">
                                    <span className="detail-field-label">Internal & External Communication</span>
                                    <span className="detail-field-value">{plan.communications}</span>
                                </div>
                                <Separator />
                                <div className="detail-field">
                                    <span className="detail-field-label">Temporary Quality Controls</span>
                                    <span className="detail-field-value">{plan.temporaryQualityControls}</span>
                                </div>
                                <div className="detail-field">
                                    <span className="detail-field-label">Recovery / Restart Criteria</span>
                                    <span className="detail-field-value">{plan.recoveryRestartCriteria}</span>
                                </div>

                                {(plan.notes || plan.planLocationLink) && (
                                    <>
                                        <Separator />
                                        {plan.planLocationLink && (
                                            <div className="detail-field">
                                                <span className="detail-field-label">Plan Location / Link</span>
                                                <a href={plan.planLocationLink} target="_blank" rel="noreferrer" className="queue-ref">{plan.planLocationLink}</a>
                                            </div>
                                        )}
                                        {plan.notes && (
                                            <div className="detail-field">
                                                <span className="detail-field-label">Notes</span>
                                                <span className="detail-field-value">{plan.notes}</span>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </TabsContent>

                        <TabsContent value="tests">
                            <div className="detail-section">
                                <div className="page-header">
                                    <div>
                                        <h3 className="detail-section-title">Testing Requirements</h3>
                                        <div className="table-user">
                                            <div>
                                                <span className="detail-field-label">Next Test Due</span><br />
                                                {overdue ? (
                                                    <span className="badge badge-critical">{formatDate(plan.nextTestDue)}</span>
                                                ) : (
                                                    <span className="detail-field-value">{formatDate(plan.nextTestDue)}</span>
                                                )}
                                            </div>
                                            <div>
                                                <span className="detail-field-label">Frequency</span><br />
                                                <span className="detail-field-value">{TEST_FREQUENCY_LABELS[plan.testFrequency]}</span>
                                            </div>
                                            {plan.testMethod && (
                                                <div>
                                                    <span className="detail-field-label">Current Method</span><br />
                                                    <span className="detail-field-value">{TEST_METHOD_LABELS[plan.testMethod]}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    {(isExpertAdmin && (plan.status === 'active' || plan.status === 'monitoring')) && (
                                        <Button onClick={() => setTestDialogOpen(true)}>Record Test</Button>
                                    )}
                                </div>

                                <h3 className="detail-section-title">Test History</h3>
                                {plan.testHistory.length === 0 ? (
                                    <div className="empty-state">
                                        <History className="empty-state-icon" />
                                        <p className="empty-state-text">No tests recorded yet.</p>
                                    </div>
                                ) : (
                                    <Table className="dense-table">
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Date</TableHead>
                                                <TableHead>Method</TableHead>
                                                <TableHead>Result</TableHead>
                                                <TableHead>Evidence Notes</TableHead>
                                                <TableHead>Tested By</TableHead>
                                                <TableHead>Next Test Set</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {plan.testHistory.map(record => {
                                                const tester = allUsers.find(u => u.id === record.testedById)
                                                return (
                                                    <TableRow key={record.id}>
                                                        <TableCell><span className="user-name">{formatDate(record.testDate)}</span></TableCell>
                                                        <TableCell>{TEST_METHOD_LABELS[record.method]}</TableCell>
                                                        <TableCell><TestResultBadge result={record.result} /></TableCell>
                                                        <TableCell><span className="detail-field-value">{record.evidenceNotes}</span></TableCell>
                                                        <TableCell>{tester?.name || '—'}</TableCell>
                                                        <TableCell>{formatDate(record.nextTestDue)}</TableCell>
                                                    </TableRow>
                                                )
                                            })}
                                        </TableBody>
                                    </Table>
                                )}
                            </div>
                        </TabsContent>

                        <TabsContent value="lifecycle">
                            <div className="detail-section">
                                <h3 className="detail-section-title">Record Details</h3>
                                <div className="form-grid">
                                    <div className="detail-field">
                                        <span className="detail-field-label">Raised By</span>
                                        <span className="detail-field-value">{allUsers.find(u => u.id === plan.raisedById)?.name || plan.raisedById}</span>
                                    </div>
                                    <div className="detail-field">
                                        <span className="detail-field-label">Raised Date</span>
                                        <span className="detail-field-value">{formatDate(plan.raisedDate)}</span>
                                    </div>
                                    <div className="detail-field">
                                        <span className="detail-field-label">Last Modified</span>
                                        <span className="detail-field-value">{formatDate(plan.lastModifiedDate)}</span>
                                    </div>
                                    <div className="detail-field">
                                        <span className="detail-field-label">Status</span>
                                        <span className="detail-field-value"><ContingencyStatusBadge status={plan.status} /></span>
                                    </div>
                                </div>
                            </div>
                        </TabsContent>
                    </Tabs>
                </div>

                <div className="detail-sidebar">
                    {overdue && (
                        <div className="info-banner">
                            <div className="form-error">
                                <AlertTriangle className="icon-sm" /> OVERDUE TEST
                            </div>
                            <p className="form-description">
                                This plan is due for testing. Compliance is failing.
                            </p>
                        </div>
                    )}

                    <div className="detail-section">
                        <h3 className="detail-section-title">Status</h3>
                        <div className="lifecycle-strip">
                            <div className="lifecycle-step">
                                <div className={`lifecycle-step-dot ${plan.status === 'draft' ? 'lifecycle-step-dot-active' : 'lifecycle-step-dot-done'}`} />
                                <span className={`lifecycle-step-label ${plan.status === 'draft' ? 'lifecycle-step-label-active' : ''}`}>Draft</span>
                            </div>
                            <div className="lifecycle-step-line" />
                            <div className="lifecycle-step">
                                <div className={`lifecycle-step-dot ${['draft', 'suspended'].includes(plan.status) ? '' : plan.status === 'active' ? 'lifecycle-step-dot-active' : 'lifecycle-step-dot-done'}`} />
                                <span className={`lifecycle-step-label ${plan.status === 'active' ? 'lifecycle-step-label-active' : ''}`}>Active</span>
                            </div>
                            <div className="lifecycle-step-line" />
                            <div className="lifecycle-step">
                                <div className={`lifecycle-step-dot ${['draft', 'active', 'suspended'].includes(plan.status) ? '' : plan.status === 'monitoring' ? 'lifecycle-step-dot-active' : 'lifecycle-step-dot-done'}`} />
                                <span className={`lifecycle-step-label ${plan.status === 'monitoring' ? 'lifecycle-step-label-active' : ''}`}>Monitoring</span>
                            </div>
                            <div className="lifecycle-step-line" />
                            <div className="lifecycle-step">
                                <div className={`lifecycle-step-dot ${plan.status === 'archived' ? 'lifecycle-step-dot-active' : ''}`} />
                                <span className={`lifecycle-step-label ${plan.status === 'archived' ? 'lifecycle-step-label-active' : ''}`}>Archived</span>
                            </div>
                            {plan.status === 'suspended' && (
                                <div className="lifecycle-step">
                                    <div className="lifecycle-step-dot lifecycle-step-dot-active" />
                                    <span className="lifecycle-step-label lifecycle-step-label-active">Suspended</span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="detail-section">
                        <h3 className="detail-section-title">Controls</h3>

                        <div className="form-field">
                            {isExpertAdmin && (
                                <Button variant="outline" onClick={() => setSheetOpen(true)}>
                                    Edit Plan
                                </Button>
                            )}

                            {isExpertAdmin && plan.status === 'draft' && (
                                <Button onClick={activatePlan}>
                                    Activate Plan
                                </Button>
                            )}

                            {isExpertAdmin && plan.status === 'active' && (
                                <Button variant="outline" onClick={() => { updateContingencyPlan(plan.id, { status: 'monitoring' }); toast.success('Moved to Monitoring') }}>
                                    Move to Monitoring
                                </Button>
                            )}

                            {isExpertAdmin && (plan.status === 'active' || plan.status === 'monitoring') && (
                                <Button variant="outline" onClick={() => { updateContingencyPlan(plan.id, { status: 'archived' }); toast.success('Plan Archived') }}>
                                    Archive Plan
                                </Button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {sheetOpen && <ContingencyFormSheet open={sheetOpen} onOpenChange={setSheetOpen} planId={plan.id} />}
            {testDialogOpen && <RecordTestDialog open={testDialogOpen} onOpenChange={setTestDialogOpen} plan={plan} />}
        </div>
    )
}
