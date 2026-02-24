import { useState } from 'react'
import { FolderOpen, MoreHorizontal, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle,
} from '@/components/ui/sheet'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useApp } from '@/context/AppContext'
import { type PackStatus, type RiskPack } from '@/types'
import { toast } from 'sonner'

const PACK_STATUS_LABELS: Record<PackStatus, string> = {
  draft:     'Draft',
  submitted: 'Submitted',
  revised:   'Revised',
}

const PACK_STATUS_CLASS: Record<PackStatus, string> = {
  draft:     'badge badge-neutral',
  submitted: 'badge badge-primary',
  revised:   'badge badge-warning',
}

const DOC_TYPE_LABELS: Record<RiskPack['documentType'], string> = {
  'RAM':             'RAM',
  'Risk Assessment': 'Risk Assessment',
  'Client Template': 'Client Template',
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function RiskPacksPage() {
  const { packs, addPack, allUsers, currentUser, navigate } = useApp()

  const canEdit = currentUser.role === 'expert' || currentUser.role === 'admin'

  const [sheetOpen, setSheetOpen] = useState(false)

  // ── New Pack form state ──────────────────────────────────────────────────────
  const [name, setName] = useState('')
  const [clientName, setClientName] = useState('')
  const [projectIdentifier, setProjectIdentifier] = useState('')
  const [site, setSite] = useState('')
  const [documentType, setDocumentType] = useState<RiskPack['documentType']>('RAM')
  const [confidentialityLevel, setConfidentialityLevel] = useState<RiskPack['confidentialityLevel']>('internal')
  const [ownerId, setOwnerId] = useState(currentUser.id)

  function resetForm() {
    setName('')
    setClientName('')
    setProjectIdentifier('')
    setSite('')
    setDocumentType('RAM')
    setConfidentialityLevel('internal')
    setOwnerId(currentUser.id)
  }

  function handleOpenSheet() {
    resetForm()
    setSheetOpen(true)
  }

  function handleSubmit() {
    if (!name.trim()) { toast.error('Pack name is required.'); return }
    if (!clientName.trim()) { toast.error('Client name is required.'); return }
    if (!projectIdentifier.trim()) { toast.error('Project / Job Identifier is required.'); return }

    const newPack = addPack({
      name: name.trim(),
      clientName: clientName.trim(),
      projectIdentifier: projectIdentifier.trim(),
      site: site.trim(),
      documentType,
      confidentialityLevel,
      ownerId,
      status: 'draft',
    })

    toast.success('Risk Pack created.')
    setSheetOpen(false)
    navigate({ page: 'risk-pack-detail', packId: newPack.id })
  }

  const expertUsers = allUsers.filter(u => u.role === 'expert' || u.role === 'admin' || u.role === 'approver')

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Risk Packs</h1>
          <p className="page-subtitle">
            {packs.length} pack{packs.length !== 1 ? 's' : ''} — client Risk Analysis &amp; Mitigation documents
          </p>
        </div>
        <div className="page-header-actions">
          {canEdit && (
            <Button onClick={handleOpenSheet}>
              <Plus className="icon-sm" /> New Risk Pack
            </Button>
          )}
        </div>
      </div>

      <div className="data-card">
        <div className="data-card-content">
          {packs.length === 0 ? (
            <div className="empty-state">
              <FolderOpen className="empty-state-icon icon-lg" />
              <p className="empty-state-title">No risk packs yet</p>
              <p className="empty-state-text">Create a Risk Pack to compile closed risks into a client document.</p>
            </div>
          ) : (
            <Table className="dense-table">
              <TableHeader>
                <TableRow>
                  <TableHead>Pack Name</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Project ID</TableHead>
                  <TableHead>Document Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Version</TableHead>
                  <TableHead>Last Modified</TableHead>
                  <TableHead className="table-actions-header">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {packs.map(pack => {
                  const owner = allUsers.find(u => u.id === pack.ownerId)
                  return (
                    <TableRow
                      key={pack.id}
                      className="table-row-clickable"
                      tabIndex={0}
                      onClick={() => navigate({ page: 'risk-pack-detail', packId: pack.id })}
                      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate({ page: 'risk-pack-detail', packId: pack.id }) } }}
                    >
                      <TableCell>
                        <span className="cell-truncate font-medium" title={pack.name}>{pack.name}</span>
                      </TableCell>
                      <TableCell>
                        <span className="cell-truncate" title={pack.clientName}>{pack.clientName}</span>
                      </TableCell>
                      <TableCell>
                        <span className="ref-cell">{pack.projectIdentifier}</span>
                      </TableCell>
                      <TableCell>{DOC_TYPE_LABELS[pack.documentType]}</TableCell>
                      <TableCell>
                        <span className={PACK_STATUS_CLASS[pack.status]}>{PACK_STATUS_LABELS[pack.status]}</span>
                      </TableCell>
                      <TableCell>{owner?.name ?? '—'}</TableCell>
                      <TableCell>v{pack.version}</TableCell>
                      <TableCell>{formatDate(pack.lastModifiedDate)}</TableCell>
                      <TableCell className="table-actions-cell" onClick={e => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="table-action-btn" aria-label="Pack actions">
                              <MoreHorizontal className="icon-xs" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => navigate({ page: 'risk-pack-detail', packId: pack.id })}>
                              View / Edit
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </div>
      </div>

      {/* ── New Pack Sheet ── */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="pack-form-sheet" side="right">
          <SheetHeader>
            <SheetTitle>New Risk Pack</SheetTitle>
          </SheetHeader>

          <div className="pack-form-body">
            <div className="form-field">
              <Label className="form-label" htmlFor="pack-name">Pack Name</Label>
              <Input
                id="pack-name"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Precision Components Ltd — Q2 2026 RAM"
              />
            </div>

            <div className="form-field">
              <Label className="form-label" htmlFor="pack-client">Client Name</Label>
              <Input
                id="pack-client"
                value={clientName}
                onChange={e => setClientName(e.target.value)}
                placeholder="e.g. Precision Components Ltd"
              />
            </div>

            <div className="form-field">
              <Label className="form-label" htmlFor="pack-project">Project / Job Identifier</Label>
              <Input
                id="pack-project"
                value={projectIdentifier}
                onChange={e => setProjectIdentifier(e.target.value)}
                placeholder="e.g. PCL-2026-Q2"
              />
            </div>

            <div className="form-field">
              <Label className="form-label" htmlFor="pack-site">Site / Location (optional)</Label>
              <Input
                id="pack-site"
                value={site}
                onChange={e => setSite(e.target.value)}
                placeholder="e.g. Main Site"
              />
            </div>

            <div className="form-field">
              <Label className="form-label" htmlFor="pack-doctype">Document Type</Label>
              <Select value={documentType} onValueChange={v => setDocumentType(v as RiskPack['documentType'])}>
                <SelectTrigger id="pack-doctype"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="RAM">RAM</SelectItem>
                  <SelectItem value="Risk Assessment">Risk Assessment</SelectItem>
                  <SelectItem value="Client Template">Client Template</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="form-field">
              <Label className="form-label" htmlFor="pack-confidentiality">Confidentiality Level</Label>
              <Select value={confidentialityLevel} onValueChange={v => setConfidentialityLevel(v as RiskPack['confidentialityLevel'])}>
                <SelectTrigger id="pack-confidentiality"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="internal">Internal</SelectItem>
                  <SelectItem value="client_confidential">Client Confidential</SelectItem>
                  <SelectItem value="public">Public</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="form-field">
              <Label className="form-label" htmlFor="pack-owner">Owner</Label>
              <Select value={ownerId} onValueChange={setOwnerId}>
                <SelectTrigger id="pack-owner"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {expertUsers.map(u => (
                    <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <SheetFooter>
            <Button variant="outline" onClick={() => setSheetOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmit}>Create Pack</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}
