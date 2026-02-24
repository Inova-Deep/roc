import { useState } from 'react'
import { AlertCircle, ArrowLeft, Download, FileText, Info, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { useApp } from '@/context/AppContext'
import { RatingBadge } from '@/components/shared/RatingBadge'
import {
  CATEGORY_LABELS, type RiskPackItem, type PackStatus,
} from '@/types'
import { toast } from 'sonner'

interface RiskPackDetailPageProps {
  packId: string
}

const PACK_STATUS_CLASS: Record<PackStatus, string> = {
  draft:     'badge badge-neutral',
  submitted: 'badge badge-primary',
  revised:   'badge badge-warning',
}

const PACK_STATUS_LABELS: Record<PackStatus, string> = {
  draft:     'Draft',
  submitted: 'Submitted',
  revised:   'Revised',
}

const CONFIDENTIALITY_LABELS: Record<string, string> = {
  internal:            'Internal',
  client_confidential: 'Client Confidential',
  public:              'Public',
}

function newId(): string {
  return `pi-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

// ─── Pack Item Card ────────────────────────────────────────────────────────────

interface PackItemCardProps {
  item: RiskPackItem
  packId: string
  allItems: RiskPackItem[]
  canEdit: boolean
}

function PackItemCard({ item, packId, allItems, canEdit }: PackItemCardProps) {
  const { risks, updatePack } = useApp()

  const sourceRisk = risks.find(r => r.id === item.sourceRiskId)

  const [applicabilityNotes, setApplicabilityNotes] = useState(item.applicabilityNotes)
  const [jobResponsibleRole, setJobResponsibleRole] = useState(item.jobResponsibleRole)
  const [additionalMitigations, setAdditionalMitigations] = useState(item.additionalMitigations ?? '')

  const isDirty =
    applicabilityNotes !== item.applicabilityNotes ||
    jobResponsibleRole !== item.jobResponsibleRole ||
    additionalMitigations !== (item.additionalMitigations ?? '')

  function handleSave() {
    const updatedItem: RiskPackItem = {
      ...item,
      applicabilityNotes,
      jobResponsibleRole,
      additionalMitigations: additionalMitigations.trim() || undefined,
    }
    updatePack(packId, {
      items: allItems.map(i => i.id === item.id ? updatedItem : i),
    })
    toast.success('Item saved.')
  }

  function handleRemove() {
    updatePack(packId, {
      items: allItems.filter(i => i.id !== item.id),
    })
    toast.success('Risk removed from pack.')
  }

  return (
    <div className="pack-item-card">
      {/* Source risk header */}
      <div className="pack-item-source">
        <span className="pack-item-source-ref">{sourceRisk?.referenceNo ?? '—'}</span>
        <div className="pack-item-source-info">
          <span className="pack-item-source-title">
            {sourceRisk?.title ?? 'Unknown Risk'}
          </span>
          <div className="pack-item-source-meta">
            {sourceRisk && <RatingBadge label={sourceRisk.inherent.label} score={sourceRisk.inherent.score} />}
            {sourceRisk && (
              <span className="pack-item-source-category">
                {CATEGORY_LABELS[sourceRisk.category]}
              </span>
            )}
          </div>
        </div>
        {canEdit && (
          <Button
            variant="ghost"
            size="icon"
            className="pack-item-remove"
            aria-label="Remove from pack"
            onClick={handleRemove}
          >
            <Trash2 className="icon-sm" />
          </Button>
        )}
      </div>

      {/* Tailoring fields */}
      <div className="pack-item-tailoring">
        <div className="pack-item-tailoring-grid">
          <div className="form-field">
            <Label className="form-label" htmlFor={`apn-${item.id}`}>Applicability Notes</Label>
            <Textarea
              id={`apn-${item.id}`}
              value={applicabilityNotes}
              onChange={e => setApplicabilityNotes(e.target.value)}
              placeholder="Describe how this risk applies to this job/client context."
              rows={3}
              disabled={!canEdit}
            />
          </div>

          <div className="form-field">
            <Label className="form-label" htmlFor={`role-${item.id}`}>Job Responsible Role</Label>
            <Input
              id={`role-${item.id}`}
              value={jobResponsibleRole}
              onChange={e => setJobResponsibleRole(e.target.value)}
              placeholder="e.g. Production Supervisor"
              disabled={!canEdit}
            />
          </div>
        </div>

        <div className="form-field">
          <Label className="form-label" htmlFor={`mits-${item.id}`}>Additional Mitigations (optional)</Label>
          <Textarea
            id={`mits-${item.id}`}
            value={additionalMitigations}
            onChange={e => setAdditionalMitigations(e.target.value)}
            placeholder="Any job-specific mitigations beyond those in the source risk record."
            rows={2}
            disabled={!canEdit}
          />
        </div>

        {canEdit && (
          <div className="pack-item-save-row">
            <Button size="sm" onClick={handleSave} disabled={!isDirty}>
              Save Item
            </Button>
            {isDirty && <span className="pack-item-unsaved">Unsaved changes</span>}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function RiskPackDetailPage({ packId }: RiskPackDetailPageProps) {
  const { packs, risks, updatePack, allUsers, currentUser, navigate } = useApp()

  const pack = packs.find(p => p.id === packId)

  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerSearch, setPickerSearch] = useState('')
  const [selectedRiskIds, setSelectedRiskIds] = useState<Set<string>>(new Set())

  if (!pack) {
    return (
      <div className="empty-state empty-state-tall">
        <AlertCircle className="empty-state-icon icon-lg" />
        <p className="empty-state-text">Risk Pack not found.</p>
        <Button variant="outline" onClick={() => navigate({ page: 'risk-packs' })}>
          Back to Risk Packs
        </Button>
      </div>
    )
  }

  const canEdit = currentUser.role === 'expert' || currentUser.role === 'admin'
  const owner = allUsers.find(u => u.id === pack.ownerId)

  // ── Risk picker ────────────────────────────────────────────────────────────

  const alreadyAddedIds = new Set(pack.items.map(i => i.sourceRiskId))

  const closedRisks = risks.filter(r =>
    r.status === 'closed' && !alreadyAddedIds.has(r.id)
  )

  const filteredClosedRisks = closedRisks.filter(r => {
    if (!pickerSearch.trim()) return true
    const q = pickerSearch.trim().toLowerCase()
    return (
      r.referenceNo.toLowerCase().includes(q) ||
      r.title.toLowerCase().includes(q) ||
      r.description.toLowerCase().includes(q)
    )
  })

  function toggleRiskSelection(riskId: string) {
    setSelectedRiskIds(prev => {
      const next = new Set(prev)
      if (next.has(riskId)) next.delete(riskId)
      else next.add(riskId)
      return next
    })
  }

  function handleAddRisks() {
    if (!pack) return
    if (selectedRiskIds.size === 0) { toast.error('Select at least one risk.'); return }
    const newItems: RiskPackItem[] = Array.from(selectedRiskIds).map(riskId => ({
      id: newId(),
      sourceRiskId: riskId,
      applicabilityNotes: '',
      jobResponsibleRole: '',
    }))
    updatePack(pack.id, { items: [...pack.items, ...newItems] })
    toast.success(`${newItems.length} risk${newItems.length !== 1 ? 's' : ''} added to pack.`)
    setPickerOpen(false)
    setPickerSearch('')
    setSelectedRiskIds(new Set())
  }

  function handleOpenPicker() {
    setPickerSearch('')
    setSelectedRiskIds(new Set())
    setPickerOpen(true)
  }

  // ── Status actions ─────────────────────────────────────────────────────────

  function handleMarkSubmitted() {
    if (!pack) return
    updatePack(pack.id, { status: 'submitted', version: pack.version + 1 })
    toast.success(`Pack marked as Submitted — v${pack.version + 1}.`)
  }

  function handleMarkRevised() {
    if (!pack) return
    updatePack(pack.id, { status: 'revised', version: pack.version + 1 })
    toast.success(`Pack marked as Revised — v${pack.version + 1}.`)
  }

  function handleExportDocx() {
    if (!pack) return
    toast.success(`Export generated: ${pack.name} v${pack.version}.docx`)
  }

  function handleExportPdf() {
    if (!pack) return
    toast.success(`Export generated: ${pack.name} v${pack.version}.pdf`)
  }

  return (
    <div>
      {/* ── Header ── */}
      <div className="detail-header">
        <div className="detail-header-row">
          <div className="detail-header-left">
            <Button variant="ghost" size="sm" onClick={() => navigate({ page: 'risk-packs' })}>
              <ArrowLeft className="icon-sm" /> Back
            </Button>
          </div>
          <div className="page-header-actions pack-actions">
            {canEdit && pack.status === 'draft' && (
              <Button variant="outline" size="sm" onClick={handleMarkSubmitted}>
                Mark as Submitted
              </Button>
            )}
            {canEdit && pack.status === 'submitted' && (
              <Button variant="outline" size="sm" onClick={handleMarkRevised}>
                Mark as Revised
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={handleExportDocx}>
              <Download className="icon-sm" /> Export DOCX
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportPdf}>
              <FileText className="icon-sm" /> Export PDF
            </Button>
            {canEdit && (
              <Button size="sm" onClick={handleOpenPicker}>
                <Plus className="icon-sm" /> Add Risk
              </Button>
            )}
          </div>
        </div>

        <div className="pack-header">
          <div className="pack-header-title-row">
            <h1 className="page-title">{pack.name}</h1>
            <span className={PACK_STATUS_CLASS[pack.status]}>{PACK_STATUS_LABELS[pack.status]}</span>
            <span className="pack-version-badge">v{pack.version}</span>
          </div>
          <div className="pack-meta">
            <span>Client: <strong>{pack.clientName}</strong></span>
            <span className="detail-meta-sep">·</span>
            <span>Job: {pack.projectIdentifier}</span>
            <span className="detail-meta-sep">·</span>
            <span>{pack.documentType}</span>
            {pack.site && (
              <>
                <span className="detail-meta-sep">·</span>
                <span>{pack.site}</span>
              </>
            )}
            <span className="detail-meta-sep">·</span>
            <span>{CONFIDENTIALITY_LABELS[pack.confidentialityLevel]}</span>
            <span className="detail-meta-sep">·</span>
            <span>Owner: {owner?.name ?? '—'}</span>
            <span className="detail-meta-sep">·</span>
            <span>{pack.items.length} risk{pack.items.length !== 1 ? 's' : ''}</span>
          </div>
        </div>
      </div>

      {/* ── Redaction notice ── */}
      <div className="redaction-notice">
        <Info className="icon-sm" />
        <span>Default export redacts personal names, internal-only notes, and confidential attachments.</span>
      </div>

      {/* ── Pack items ── */}
      {pack.items.length === 0 ? (
        <div className="empty-state">
          <AlertCircle className="empty-state-icon icon-md" />
          <p className="empty-state-title">No risks added yet</p>
          <p className="empty-state-text">Select closed risks from the register to build this document.</p>
          {canEdit && (
            <Button onClick={handleOpenPicker} className="empty-state-action">
              <Plus className="icon-sm" /> Add Risk
            </Button>
          )}
        </div>
      ) : (
        <div className="pack-items-list">
          {pack.items.map(item => (
            <PackItemCard
              key={item.id}
              item={item}
              packId={pack.id}
              allItems={pack.items}
              canEdit={canEdit}
            />
          ))}
        </div>
      )}

      {/* ── Add Risk Dialog ── */}
      <Dialog open={pickerOpen} onOpenChange={open => { if (!open) setPickerOpen(false) }}>
        <DialogContent className="risk-picker-dialog">
          <DialogHeader>
            <DialogTitle>Add Risks to Pack</DialogTitle>
          </DialogHeader>

          <p className="risk-picker-hint">
            Only closed risks are available. Risks already in this pack are excluded.
          </p>

          <Input
            value={pickerSearch}
            onChange={e => setPickerSearch(e.target.value)}
            placeholder="Search ref, title, description…"
            className="risk-picker-search"
          />

          <ScrollArea className="risk-picker-scroll">
            {filteredClosedRisks.length === 0 ? (
              <div className="empty-state">
                <p className="empty-state-text">
                  {closedRisks.length === 0
                    ? 'No closed risks available to add.'
                    : 'No closed risks match the search.'}
                </p>
              </div>
            ) : (
              <div className="risk-picker-list">
                {filteredClosedRisks.map(risk => (
                  <div key={risk.id} className="risk-picker-row">
                    <Checkbox
                      id={`pick-${risk.id}`}
                      checked={selectedRiskIds.has(risk.id)}
                      onCheckedChange={() => toggleRiskSelection(risk.id)}
                    />
                    <label htmlFor={`pick-${risk.id}`} className="risk-picker-label">
                      <span className="risk-picker-ref">{risk.referenceNo}</span>
                      <span className="risk-picker-title">{risk.title}</span>
                      <div className="risk-picker-badges">
                        <RatingBadge label={risk.inherent.label} />
                        <span className="risk-picker-category">{CATEGORY_LABELS[risk.category]}</span>
                      </div>
                    </label>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          <Separator />

          <DialogFooter>
            <span className="risk-picker-count">
              {selectedRiskIds.size} selected
            </span>
            <Button variant="outline" onClick={() => setPickerOpen(false)}>Cancel</Button>
            <Button onClick={handleAddRisks} disabled={selectedRiskIds.size === 0}>
              Add {selectedRiskIds.size > 0 ? selectedRiskIds.size : ''} Risk{selectedRiskIds.size !== 1 ? 's' : ''}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
