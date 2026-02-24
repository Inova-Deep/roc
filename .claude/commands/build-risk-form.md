# Agent: Build Risk Create / Edit Form

You are building the form to create and edit risks. It appears as a wide side Sheet panel for creation, and replaces the detail view for editing.

## Before you start

Read:
- `docs/ui.md` — form patterns, sheet pattern
- `src/types/index.ts` — Risk, buildAssessment(), RISK_MATRIX, LIKELIHOOD_LABELS, IMPACT_LABELS, CATEGORY_LABELS, requiresPublishApproval(), REVIEW_CADENCE_DEFAULTS
- `src/context/AppContext.tsx` — `addRisk()`, `updateRisk()`, `currentUser`, `allUsers`
- `src/components/shared/` — RatingBadge

## What to install

```bash
npx shadcn add input label select textarea switch checkbox popover calendar
```

## File to create

### `src/components/risks/RiskForm.tsx`

A form component used in two contexts:
- **Create**: rendered inside a `<Sheet>` (triggered from Register page "New Risk" button)
- **Edit**: rendered as full-page content in the detail route (triggered from risk detail page "Edit" button)

Accept props:
```tsx
interface RiskFormProps {
  mode: 'create' | 'edit'
  initialRisk?: Partial<Risk>
  onSuccess: (risk: Risk) => void
  onCancel: () => void
}
```

---

### Form sections

#### Section A: Basic Information (2-column form grid)

- **Title** (full width) — `Input`, required
- **Description** (full width) — `Textarea`, rows=4, required
- **Category** — `Select` using CATEGORY_LABELS
- **Site** — `Input` (or `Select` with predefined list: "Main Site", "Site B", "Remote")
- **Area** — `Input`, optional
- **Process** — `Input`, optional
- **Project** — `Input`, optional
- **Risk Owner** — `Select` from `allUsers` filtered to `expert`/`approver`/`admin` roles
- **Existing Controls** — `Textarea`, rows=3

#### Section B: Inherent Risk Assessment (interactive 5×5 matrix)

This is the key UI element. Render a 5×5 grid where:
- Rows = Likelihood 5 (top) → 1 (bottom), labelled on left
- Cols = Impact 1 (left) → 5 (right), labelled on top
- Each cell is coloured by its rating label (use `--rating-*` CSS variables)
- Clicking a cell selects that (Likelihood, Impact) combination

But first, the user scores **Impact by dimension (Q, H, S, E)** separately using 4 `Select` components (1–5 with IMPACT_LABELS). The **overall impact** auto-calculates as `max(Q, H, S, E)` and the matrix automatically highlights the correct cell.

Below the matrix, show the calculated rating in large text:
```
Inherent Rating: [RatingBadge] — Score: L × Impact = N/25
```

Show a brief description of what each likelihood level means (Rare, Unlikely, etc.) below the likelihood selector.

The Likelihood selector: 5 buttons (1–5) with the label below each. Selected one is highlighted with `--brand-primary` background.

#### Section C: Existing Controls

Already captured in Section A, but render a note: "Residual risk scoring is not required now. It will be mandatory before closing the risk."

#### Section D: Confidentiality

- `Switch` "Mark as Confidential"
- If on: `Textarea` for reason (required), note about access scope

#### Section E: Review Schedule

Auto-populated from the calculated rating label:
- Review cadence (shown as read-only, e.g. "Every 4 weeks (High risk default)")
- Next Review Date — `DatePicker` (calendar + popover pattern from `docs/ui.md`), default = today + cadence weeks

---

### Validation (before save)

Required fields for saving as Draft:
- Title, description, category, site, ownerId, existingControls
- All 4 impact dimensions (Q/H/S/E) + likelihood

Show inline error messages using `.form-error` class.

If publishing directly (Low/Medium/High) — show a confirmation: "This risk will be published to the register immediately."

If Very High/Extreme — show info: "This risk rating requires Approver approval before it can be published. It will be saved as Draft and submitted for approval."

---

### Submit actions

- **Save as Draft** — calls `addRisk()` or `updateRisk()` with `status: 'draft'`
- **Publish** (only if Low/Medium/High) — calls `addRisk()` with `status: 'active'`
- **Submit for Approval** (only if Very High/Extreme) — calls `addRisk()` with `status: 'pending_publish_approval'`

On success: `toast.success(...)` and call `onSuccess(risk)`.

---

## Semantic classes to add to `src/index.css`

```css
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-md); }
.form-field { display: flex; flex-direction: column; gap: var(--space-xs); }
.form-field-full { grid-column: 1 / -1; }
.form-label { font-size: 0.875rem; font-weight: 500; color: var(--text-body); }
.form-description { font-size: 0.75rem; color: var(--text-caption); }
.form-error { font-size: 0.75rem; color: var(--brand-critical); }
.form-actions { display: flex; justify-content: flex-end; gap: var(--space-sm); padding-top: var(--space-lg); border-top: var(--border-subtle); margin-top: var(--space-lg); }
.form-section-title { font-size: 1rem; font-weight: 600; color: var(--text-heading); margin-bottom: var(--space-sm); padding-bottom: var(--space-xs); border-bottom: var(--border-subtle); }

/* Matrix */
.matrix-grid { display: grid; grid-template-columns: auto repeat(5, 1fr); gap: 3px; max-width: 420px; }
.matrix-cell { height: 44px; border-radius: var(--radius-sm); cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 0.75rem; transition: opacity 0.1s, outline 0.1s; }
.matrix-cell-selected { outline: 3px solid var(--text-heading); outline-offset: 1px; }
.matrix-cell:hover { opacity: 0.85; }
.likelihood-btn { padding: var(--space-xs) var(--space-sm); border-radius: var(--radius-md); border: var(--border-strong); background: var(--bg-surface); cursor: pointer; text-align: center; transition: background 0.15s; }
.likelihood-btn-selected { background: var(--brand-primary); color: var(--bg-surface); border-color: var(--brand-primary); }

.sheet-panel { width: min(680px, 90vw) !important; }
.sheet-body { flex: 1; overflow-y: auto; padding: var(--space-lg); }
.sheet-footer { padding: var(--space-md) var(--space-lg); border-top: var(--border-subtle); display: flex; justify-content: flex-end; gap: var(--space-sm); }
```

## Rules

- Interactive 5×5 matrix is the centrepiece — make it visually clear and usable
- Impact must be scored per dimension (Q/H/S/E) — the matrix cell derives automatically
- `buildAssessment()` from `src/types/index.ts` computes the full `RiskAssessment` object
- NO Tailwind utilities in feature TSX
- Use `toast.success/error` for feedback
