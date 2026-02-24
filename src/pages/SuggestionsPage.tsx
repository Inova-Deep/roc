import { useState } from 'react'
import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  MessageSquare,
  MoreHorizontal,
  Plus,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useApp } from '@/context/AppContext'
import {
  type SuggestionStatus,
  SUGGESTION_STATUS_LABELS,
} from '@/types'
import { toast } from 'sonner'

type TriageAction = 'convert' | 'more_info' | 'reject' | 'note' | 'submit'

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function SuggestionStatusBadge({ status }: { status: SuggestionStatus }) {
  const classMap: Record<SuggestionStatus, string> = {
    received:       'badge badge-neutral',
    needs_more_info:'badge badge-warning',
    converted:      'badge badge-success',
    rejected:       'badge badge-neutral',
  }
  return <span className={classMap[status]}>{SUGGESTION_STATUS_LABELS[status]}</span>
}

export function SuggestionsPage() {
  const { suggestions, addSuggestion, updateSuggestion, allUsers, currentUser } = useApp()

  const isExpert = ['expert', 'approver', 'admin'].includes(currentUser.role)

  // ── Reporter/Viewer submit form ──────────────────────────────────────────────
  const [titleInput, setTitleInput] = useState('')
  const [descInput, setDescInput] = useState('')
  const [locationInput, setLocationInput] = useState('')

  function handleSubmit() {
    const title = titleInput.trim()
    const description = descInput.trim()
    if (!title || !description) {
      toast.error('Please fill in the risk title and description.')
      return
    }
    addSuggestion({ title, description, location: locationInput.trim() || undefined })
    setTitleInput('')
    setDescInput('')
    setLocationInput('')
    toast.success('Your suggestion has been submitted. An expert will review it shortly.')
  }

  // ── Expert triage state ──────────────────────────────────────────────────────
  const [statusFilter, setStatusFilter] = useState<'all' | SuggestionStatus>('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [dialogAction, setDialogAction] = useState<TriageAction | null>(null)
  const [dialogId, setDialogId] = useState<string | null>(null)
  const [dialogText, setDialogText] = useState('')
  const [submitDialogOpen, setSubmitDialogOpen] = useState(false)

  // For "New Suggestion" dialog (Expert can also submit)
  const [newTitle, setNewTitle] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [newLocation, setNewLocation] = useState('')

  function openAction(action: TriageAction, id: string, prefill = '') {
    setDialogAction(action)
    setDialogId(id)
    setDialogText(prefill)
  }

  function closeDialog() {
    setDialogAction(null)
    setDialogId(null)
    setDialogText('')
  }

  function handleDialogConfirm() {
    if (!dialogId || !dialogAction) return

    switch (dialogAction) {
      case 'convert':
        updateSuggestion(dialogId, {
          status: 'converted',
          expertNotes: dialogText.trim() || undefined,
          convertedToRiskId: 'TBD',
        })
        toast.success('Suggestion converted to a risk.')
        break
      case 'more_info':
        if (!dialogText.trim()) {
          toast.error('Please describe what additional information is needed.')
          return
        }
        updateSuggestion(dialogId, {
          status: 'needs_more_info',
          requestedInfoDetails: dialogText.trim(),
        })
        toast.success('More information requested.')
        break
      case 'reject':
        if (!dialogText.trim()) {
          toast.error('Please provide a rationale for not progressing this suggestion.')
          return
        }
        updateSuggestion(dialogId, {
          status: 'rejected',
          rejectedRationale: dialogText.trim(),
          expertNotes: dialogText.trim(),
        })
        toast.success('Suggestion marked as not progressed.')
        break
      case 'note':
        updateSuggestion(dialogId, { expertNotes: dialogText.trim() || undefined })
        toast.success('Expert note saved.')
        break
    }
    closeDialog()
  }

  function handleNewSuggestion() {
    const title = newTitle.trim()
    const desc = newDesc.trim()
    if (!title || !desc) {
      toast.error('Please fill in the risk title and description.')
      return
    }
    addSuggestion({ title, description: desc, location: newLocation.trim() || undefined })
    setNewTitle('')
    setNewDesc('')
    setNewLocation('')
    setSubmitDialogOpen(false)
    toast.success('Suggestion submitted.')
  }

  // ── Reporter view ────────────────────────────────────────────────────────────
  if (!isExpert) {
    const mySuggestions = suggestions
      .filter(s => s.submittedById === currentUser.id)
      .sort((a, b) => b.submittedDate.localeCompare(a.submittedDate))

    return (
      <div>
        <div className="page-header">
          <div>
            <h1 className="page-title">Risk Suggestions</h1>
            <p className="page-subtitle">Raise a risk concern and an expert will review it.</p>
          </div>
        </div>

        <div className="suggestion-form-card">
          <div className="suggestion-form-header">
            <p className="suggestion-form-title">Submit a Risk Suggestion</p>
            <p className="suggestion-form-subtitle">
              Help us manage risk — report any concern and an expert will review it.
            </p>
          </div>
          <div className="suggestion-form-fields">
            <div className="form-field">
              <Label className="form-label" htmlFor="sug-title">What is the risk?</Label>
              <Input
                id="sug-title"
                value={titleInput}
                onChange={e => setTitleInput(e.target.value)}
                placeholder="Brief title of the risk or concern"
              />
            </div>
            <div className="form-field">
              <Label className="form-label" htmlFor="sug-desc">Describe the risk</Label>
              <Textarea
                id="sug-desc"
                value={descInput}
                onChange={e => setDescInput(e.target.value)}
                placeholder="Provide as much detail as you can about the risk, its potential impact, and how it might occur."
                rows={4}
              />
            </div>
            <div className="form-field">
              <Label className="form-label" htmlFor="sug-location">Where is it? (optional)</Label>
              <Input
                id="sug-location"
                value={locationInput}
                onChange={e => setLocationInput(e.target.value)}
                placeholder="Department, area, process, or project"
              />
            </div>
            <div>
              <Button onClick={handleSubmit}>Submit Suggestion</Button>
            </div>
          </div>
        </div>

        <div className="suggestion-my-submissions">
          <p className="suggestion-my-title">My Submissions</p>
          {mySuggestions.length === 0 ? (
            <div className="empty-state">
              <MessageSquare className="empty-state-icon icon-md" />
              <p className="empty-state-text">You have not submitted any suggestions yet.</p>
            </div>
          ) : (
            <div className="data-card">
              <div className="data-card-content">
                <Table className="dense-table">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date Submitted</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Expert Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mySuggestions.map(sug => (
                      <>
                        <TableRow key={sug.id}>
                          <TableCell>{formatDate(sug.submittedDate)}</TableCell>
                          <TableCell>{sug.title}</TableCell>
                          <TableCell>{sug.location || '—'}</TableCell>
                          <TableCell><SuggestionStatusBadge status={sug.status} /></TableCell>
                          <TableCell>
                            <span className="cell-truncate" title={sug.expertNotes ?? ''}>
                              {sug.expertNotes || '—'}
                            </span>
                          </TableCell>
                        </TableRow>
                        {sug.status === 'needs_more_info' && sug.requestedInfoDetails && (
                          <TableRow key={`${sug.id}-info`} className="suggestion-expanded-row">
                            <TableCell colSpan={5}>
                              <div className="suggestion-info-box">
                                <p className="suggestion-info-box-label">Additional information requested:</p>
                                <p>{sug.requestedInfoDetails}</p>
                                <div style={{ marginTop: 'var(--space-sm)' }}>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => toast.info('Clarification submitted. An expert will follow up.')}
                                  >
                                    Add Clarification
                                  </Button>
                                </div>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }

  // ── Expert triage view ───────────────────────────────────────────────────────
  const pendingCount = suggestions.filter(s => s.status === 'received' || s.status === 'needs_more_info').length

  const filtered = suggestions
    .filter(s => statusFilter === 'all' || s.status === statusFilter)
    .sort((a, b) => b.submittedDate.localeCompare(a.submittedDate))

  const filterTabs: Array<{ key: 'all' | SuggestionStatus; label: string; count?: number }> = [
    { key: 'all', label: 'All', count: suggestions.length },
    { key: 'received', label: 'Received', count: suggestions.filter(s => s.status === 'received').length },
    { key: 'needs_more_info', label: 'Needs More Info', count: suggestions.filter(s => s.status === 'needs_more_info').length },
    { key: 'converted', label: 'Converted', count: suggestions.filter(s => s.status === 'converted').length },
    { key: 'rejected', label: 'Rejected', count: suggestions.filter(s => s.status === 'rejected').length },
  ]

  const activeSuggestion = dialogId ? suggestions.find(s => s.id === dialogId) : undefined
  const dialogTitles: Record<TriageAction, string> = {
    convert:   'Convert to Risk',
    more_info: 'Request More Information',
    reject:    'Not Progress Suggestion',
    note:      'Add Expert Note',
    submit:    'New Suggestion',
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Risk Suggestions</h1>
          <p className="page-subtitle">{pendingCount} pending triage</p>
        </div>
        <div className="page-header-actions">
          <Button onClick={() => setSubmitDialogOpen(true)}>
            <Plus className="icon-sm" /> New Suggestion
          </Button>
        </div>
      </div>

      <div className="data-card">
        <div className="filter-bar">
          <div className="filter-tab-group">
            {filterTabs.map(tab => (
              <button
                key={tab.key}
                className={`filter-tab${statusFilter === tab.key ? ' filter-tab-active' : ''}`}
                onClick={() => setStatusFilter(tab.key)}
                type="button"
              >
                {tab.label}{tab.count !== undefined ? ` (${tab.count})` : ''}
              </button>
            ))}
          </div>
        </div>

        <div className="data-card-content">
          {filtered.length === 0 ? (
            <div className="empty-state">
              <AlertCircle className="empty-state-icon icon-md" />
              <p className="empty-state-text">No suggestions in this category.</p>
            </div>
          ) : (
            <Table className="dense-table">
              <TableHeader>
                <TableRow>
                  <TableHead style={{ width: 32 }} />
                  <TableHead>Date</TableHead>
                  <TableHead>Submitted By</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="table-actions-header">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(sug => {
                  const submitter = allUsers.find(u => u.id === sug.submittedById)
                  const isExpanded = expandedId === sug.id
                  const canConvert = sug.status === 'received' || sug.status === 'needs_more_info'

                  return (
                    <>
                      <TableRow
                        key={sug.id}
                        className="table-row-clickable"
                        tabIndex={0}
                        onClick={() => setExpandedId(prev => (prev === sug.id ? null : sug.id))}
                        onKeyDown={e => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            setExpandedId(prev => (prev === sug.id ? null : sug.id))
                          }
                        }}
                      >
                        <TableCell>
                          {isExpanded
                            ? <ChevronDown className="icon-xs" />
                            : <ChevronRight className="icon-xs" />
                          }
                        </TableCell>
                        <TableCell>{formatDate(sug.submittedDate)}</TableCell>
                        <TableCell>{submitter?.name ?? '—'}</TableCell>
                        <TableCell><span className="cell-truncate" title={sug.title}>{sug.title}</span></TableCell>
                        <TableCell>{sug.location || '—'}</TableCell>
                        <TableCell><SuggestionStatusBadge status={sug.status} /></TableCell>
                        <TableCell className="table-actions-cell" onClick={e => e.stopPropagation()}>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="table-action-btn" aria-label="Suggestion actions">
                                <MoreHorizontal className="icon-xs" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {canConvert && (
                                <>
                                  <DropdownMenuItem onClick={() => openAction('convert', sug.id, sug.expertNotes ?? '')}>
                                    Convert to Risk
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => openAction('more_info', sug.id)}>
                                    Request More Information
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem onClick={() => openAction('reject', sug.id)}>
                                    Not Progress
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                </>
                              )}
                              <DropdownMenuItem onClick={() => openAction('note', sug.id, sug.expertNotes ?? '')}>
                                Add / Edit Expert Note
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>

                      {isExpanded && (
                        <TableRow key={`${sug.id}-expanded`} className="suggestion-expanded-row">
                          <TableCell colSpan={7}>
                            <div className="suggestion-expanded-content">
                              <div className="suggestion-expanded-field">
                                <span className="suggestion-expanded-label">Description</span>
                                <span className="suggestion-expanded-value">{sug.description}</span>
                              </div>
                              {sug.location && (
                                <div className="suggestion-expanded-field">
                                  <span className="suggestion-expanded-label">Location</span>
                                  <span className="suggestion-expanded-value">{sug.location}</span>
                                </div>
                              )}
                              {sug.expertNotes && (
                                <div className="suggestion-expanded-field">
                                  <span className="suggestion-expanded-label">Expert Notes</span>
                                  <span className="suggestion-expanded-value">{sug.expertNotes}</span>
                                </div>
                              )}
                              {sug.requestedInfoDetails && (
                                <div className="suggestion-expanded-field">
                                  <span className="suggestion-expanded-label">Information Requested</span>
                                  <span className="suggestion-expanded-value">{sug.requestedInfoDetails}</span>
                                </div>
                              )}
                              {sug.rejectedRationale && (
                                <div className="suggestion-expanded-field">
                                  <span className="suggestion-expanded-label">Rejection Rationale</span>
                                  <span className="suggestion-expanded-value">{sug.rejectedRationale}</span>
                                </div>
                              )}
                              {sug.convertedToRiskId && (
                                <div className="suggestion-expanded-field">
                                  <span className="suggestion-expanded-label">Converted to Risk</span>
                                  <span className="suggestion-expanded-value ref-cell">{sug.convertedToRiskId}</span>
                                </div>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </div>
      </div>

      {/* Triage action dialog */}
      <Dialog open={dialogAction !== null && dialogAction !== 'submit'} onOpenChange={open => { if (!open) closeDialog() }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{dialogAction ? dialogTitles[dialogAction] : ''}</DialogTitle>
          </DialogHeader>

          {dialogAction === 'convert' && activeSuggestion && (
            <div className="form-field dialog-field-block">
              <p className="detail-body" style={{ marginBottom: 'var(--space-sm)' }}>
                <strong>{activeSuggestion.title}</strong> will be marked as converted and a new risk entry created.
              </p>
              <Label className="form-label" htmlFor="triage-notes">Expert Notes (optional)</Label>
              <Textarea
                id="triage-notes"
                value={dialogText}
                onChange={e => setDialogText(e.target.value)}
                placeholder="Summarise the conversion rationale or any triage notes."
              />
            </div>
          )}

          {dialogAction === 'more_info' && (
            <div className="form-field dialog-field-block">
              <Label className="form-label" htmlFor="triage-info">What additional information is needed?</Label>
              <Textarea
                id="triage-info"
                value={dialogText}
                onChange={e => setDialogText(e.target.value)}
                placeholder="Describe the specific information required from the reporter."
              />
            </div>
          )}

          {dialogAction === 'reject' && (
            <div className="form-field dialog-field-block">
              <Label className="form-label" htmlFor="triage-reject">Rationale for not progressing</Label>
              <Textarea
                id="triage-reject"
                value={dialogText}
                onChange={e => setDialogText(e.target.value)}
                placeholder="Explain why this suggestion will not be progressed."
              />
            </div>
          )}

          {dialogAction === 'note' && (
            <div className="form-field dialog-field-block">
              <Label className="form-label" htmlFor="triage-expert-note">Expert Note</Label>
              <Textarea
                id="triage-expert-note"
                value={dialogText}
                onChange={e => setDialogText(e.target.value)}
                placeholder="Add an internal note about this suggestion."
              />
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>Cancel</Button>
            <Button onClick={handleDialogConfirm}>
              {dialogAction === 'convert' ? 'Confirm Conversion'
                : dialogAction === 'more_info' ? 'Send Request'
                : dialogAction === 'reject' ? 'Not Progress'
                : 'Save Note'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New suggestion dialog (Expert) */}
      <Dialog open={submitDialogOpen} onOpenChange={setSubmitDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Suggestion</DialogTitle>
          </DialogHeader>
          <div className="suggestion-form-fields">
            <div className="form-field">
              <Label className="form-label" htmlFor="new-sug-title">What is the risk?</Label>
              <Input
                id="new-sug-title"
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                placeholder="Brief title of the risk or concern"
              />
            </div>
            <div className="form-field">
              <Label className="form-label" htmlFor="new-sug-desc">Describe the risk</Label>
              <Textarea
                id="new-sug-desc"
                value={newDesc}
                onChange={e => setNewDesc(e.target.value)}
                placeholder="Provide details about the risk."
                rows={4}
              />
            </div>
            <div className="form-field">
              <Label className="form-label" htmlFor="new-sug-location">Where is it? (optional)</Label>
              <Input
                id="new-sug-location"
                value={newLocation}
                onChange={e => setNewLocation(e.target.value)}
                placeholder="Department, area, process, or project"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSubmitDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleNewSuggestion}>Submit Suggestion</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
