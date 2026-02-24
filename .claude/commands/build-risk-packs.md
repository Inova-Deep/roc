# Agent: Build Risk Packs Module

You are building the Risk Packs sub-module. Risk Packs are client-facing documents built from closed risks. They let experts compile a RAM (Risk Analysis & Mitigation) document for a client job without duplicating risks in the register.

## Before you start

Read:
- `docs/ui.md` — UI rules, Sheet pattern, form patterns
- `src/types/index.ts` — RiskPack, RiskPackItem, PackStatus
- `src/context/AppContext.tsx` — `useApp()`, `packs`, `risks`, `addPack()`, `updatePack()`, `currentUser`, `navigate()`
- `src/components/shared/` — RatingBadge

## What to install

```bash
npx shadcn add input label select textarea card badge sheet dialog checkbox scroll-area
```

## Files to create

### `src/pages/RiskPacksPage.tsx` — Pack list

**Page Header:**
```
<h1>Risk Packs</h1>
<p>Client Risk Analysis & Mitigation documents</p>
<Button>New Risk Pack</Button>  {/* Expert/Admin only */}
```

**Packs table** (`dense-table`):
Columns: Pack Name, Client, Project ID, Document Type, Status badge, Owner, Version, Last Modified, Actions dropdown (View, Edit, Export, Duplicate)

Pack status badge:
- `draft` → `badge-neutral`
- `submitted` → `badge-primary`
- `revised` → `badge-warning`

Clicking a row navigates to `{ page: 'risk-pack-detail', packId: pack.id }`.

**New Risk Pack** button (Expert/Admin only) opens a `Sheet` panel with the creation form:
- Pack name (Input, required)
- Client Name (Input, required)
- Project / Job Identifier (Input, required)
- Site / Location (Input)
- Document Type (Select: RAM | Risk Assessment | Client Template)
- Confidentiality Level (Select: Internal | Client Confidential | Public)
- Owner (Select from Expert/Admin users)

On submit: `addPack({ ... })` then navigate to the new pack's detail page.

---

### `src/pages/RiskPackDetailPage.tsx` — Pack builder

Accessed via `view.packId`. If pack not found, show "Pack not found" with back button.

**Header:**
```
← Back to Risk Packs
[Pack Name]  [Status badge]  v{version}
Client: {clientName} | Job: {projectIdentifier} | {documentType}
```

**Actions (Expert/Admin only):**
- "Add Risk" button — opens risk picker dialog
- "Mark as Submitted" → `updatePack(id, { status: 'submitted', version: pack.version + 1 })`
- "Export (DOCX)" → simulated export with `toast.success("Export generated: [Pack Name] v[N].docx")`
- "Export (PDF)" → `toast.success("Export generated: [Pack Name] v[N].pdf")`

**Pack items list** — one card per `RiskPackItem`:

Each item card shows:
1. **Source risk details** (look up from `risks` by `sourceRiskId`):
   - Reference No + Title
   - Rating badge (inherent)
   - Category
2. **Tailoring fields** (editable for Expert/Admin, read-only for others):
   - Applicability notes (`Textarea`)
   - Job responsible role (`Input`)
   - Additional mitigations (`Textarea`, optional)
   - Job-specific residual scoring (optional — link to a simple scoring widget or "Not specified")
3. **Remove from pack** button (Expert/Admin only) — removes item from `pack.items`

**Add Risk dialog** (when "Add Risk" clicked):
- Shows a searchable list of **closed risks only** (status = `closed`)
- Each row: Ref, Title, Rating badge, Category
- Checkbox to select multiple
- On confirm: append `RiskPackItem` objects to `pack.items` for each selected risk, with empty `applicabilityNotes` and `jobResponsibleRole`
- Update pack via `updatePack(id, { items: [...pack.items, ...newItems] })`

**Empty state** (no items yet):
```
No risks added yet.
Select closed risks from the register to build this document.
[Add Risk]
```

**Redaction notice** (shown at top of pack):
```
ℹ Default export redacts personal names, internal-only notes, and confidential attachments.
```

---

## Semantic classes to add to `src/index.css`

```css
.pack-header { margin-bottom: var(--space-lg); }
.pack-meta { display: flex; align-items: center; gap: var(--space-md); font-size: 0.875rem; color: var(--text-caption); flex-wrap: wrap; margin-top: var(--space-xs); }
.pack-actions { display: flex; gap: var(--space-sm); flex-wrap: wrap; }

.pack-item-card { border: var(--border-subtle); border-radius: var(--radius-lg); background: var(--bg-surface); margin-bottom: var(--space-md); overflow: hidden; }
.pack-item-source { padding: var(--space-md) var(--space-lg); background: var(--bg-subtle); border-bottom: var(--border-subtle); display: flex; align-items: center; gap: var(--space-md); }
.pack-item-source-ref { font-family: monospace; font-size: 0.8125rem; color: var(--text-caption); }
.pack-item-source-title { font-weight: 600; color: var(--text-heading); }
.pack-item-tailoring { padding: var(--space-lg); }
.pack-item-tailoring-grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-md); }
.pack-item-remove { color: var(--brand-critical); }

.risk-picker-row { display: flex; align-items: center; gap: var(--space-md); padding: var(--space-sm) 0; border-bottom: var(--border-subtle); }
.risk-picker-ref { font-family: monospace; font-size: 0.8125rem; color: var(--text-caption); min-width: 80px; }
.redaction-notice { display: flex; align-items: center; gap: var(--space-sm); padding: var(--space-sm) var(--space-md); background: oklch(0.96 0.02 250); border: 1px solid oklch(0.82 0.06 250); border-radius: var(--radius-md); font-size: 0.8125rem; margin-bottom: var(--space-lg); color: var(--text-body); }
```

## Rules

- Only `closed` risks may be added to a pack (filter accordingly in the picker)
- Pack items store tailoring data — the source risk is never modified
- Export actions are simulated (toast notification only — no real file generation needed)
- `updatePack()` for all mutations (items, status, version)
- NO Tailwind utilities in feature TSX
- Expert/Admin only for create/edit actions; Viewer/Reporter can view packs in read-only mode
