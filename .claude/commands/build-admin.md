# Agent: Build Admin Configuration Page

You are building the Admin page for the DML Risk Module. Only users with `role === 'admin'` should access this page. Others see an access denied screen.

## Before you start

Read:
- `docs/ui.md` — UI rules
- `src/types/index.ts` — RISK_MATRIX, RATING_LABEL_DISPLAY, CATEGORY_LABELS, REVIEW_CADENCE_DEFAULTS, LIKELIHOOD_LABELS, IMPACT_LABELS
- `src/context/AppContext.tsx` — `useApp()`, `currentUser`, `risks`, `suggestions`

## What to install

```bash
npx shadcn add tabs card badge table input label switch separator accordion
```

## File to create

### `src/pages/AdminPage.tsx`

**Access guard**: if `currentUser.role !== 'admin'`, render:
```tsx
<div className="access-denied">
  <ShieldOff className="icon-lg" />
  <h2>Access Denied</h2>
  <p>This section is restricted to Admin users. Use the role switcher in the sidebar to switch to the Admin role.</p>
</div>
```

---

### Tabs

#### Tab 1: Risk Matrix

Display the **5×5 risk matrix** as a read-only grid showing which label each cell maps to.

Same visual as the form's matrix (5 rows × 5 cols) but larger, with:
- Each cell showing the rating label text (e.g. "High")
- Background colour from `--rating-*` CSS variables
- Column headers: Insignificant / Minor / Significant / Major / Severe
- Row headers: Almost Certain / Likely / Moderate / Unlikely / Rare

Below the matrix: a legend showing the 6 rating labels with their colours and the **default review cadence**:

| Label | Default Review |
|-------|---------------|
| Very Low | 12 months |
| Low | 6 months |
| Medium | 3 months |
| High | 1 month |
| Very High | 2 weeks |
| Extreme | 1 week |

Show a note: "Matrix configuration and review cadence defaults are managed by the system administrator. Contact your system owner to update these settings."

---

#### Tab 2: Reference Lists (read-only for demo)

Show the configured reference data as formatted lists:

**Risk Categories** — list of all CATEGORY_LABELS values with a chip/badge for each

**Sites & Locations** — extract unique `site` values from `risks` array and display

**Likelihood Scale** — table: Score | Label | Description hint

**Impact Scale** — table: Score | Label | Description hint (for all dimensions Q/H/S/E)

Show a note: "These lists are configured per organisation policy. In production, Admins can add, edit, or archive reference list items."

---

#### Tab 3: Confidentiality Groups (read-only for demo)

Show a list of predefined confidentiality groups:
- QHSE Team (access to all risks)
- Senior Leadership (access to Very High / Extreme risks)
- Regulatory Affairs (access to compliance risks)

For each group: name, description, member count (simulated), risk count (simulated).

Show a note: "In production, confidential risk access is controlled by assigning groups to specific risk records."

---

#### Tab 4: Audit Log

A table showing recent system events derived from actual data (not simulated):

Derive audit events from:
- Each risk's `raisedDate` → "Risk RSK-XXXX created" by raisedById user
- Each `approvalDecision` with `decidedDate` → "Risk RSK-XXXX approved/rejected for publish/closure"
- Each risk `lastModifiedDate` (if different from raisedDate) → "Risk RSK-XXXX modified"
- Each suggestion `submittedDate` → "Suggestion submitted by [user]"

Table columns: Date/Time, Event Type (badge), Actor, Description, Risk Ref

Sort by date descending. Show up to 50 events.

Event type badge mapping:
- "Risk Created" → `badge-neutral`
- "Risk Modified" → `badge-neutral`
- "Approval" → `badge-success` or `badge-critical`
- "Suggestion" → `badge-primary`

---

#### Tab 5: System Settings (display only)

Show current system configuration as a settings list:

| Setting | Value |
|---------|-------|
| Organisation | Deep Manufacturing (DML) |
| Module | Risk Module v1.0 |
| Terminology | UK English |
| Evidence required from | Medium and above |
| Residual scoring | Mandatory to close |
| Confidential risks | Hidden from non-authorised users |
| Export formats | CSV, DOCX, PDF |
| Notification channels | In-app (email: future) |

Show a "This is a demo environment" banner at the top of this tab.

---

## Semantic classes to add to `src/index.css`

```css
.access-denied { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 400px; gap: var(--space-md); text-align: center; color: var(--text-caption); }
.icon-lg { width: 48px; height: 48px; }
.admin-section { margin-bottom: var(--space-xl); }
.admin-section-title { font-size: 1rem; font-weight: 600; color: var(--text-heading); margin-bottom: var(--space-md); }
.reference-chips { display: flex; flex-wrap: wrap; gap: var(--space-xs); }
.settings-table { width: 100%; border-collapse: collapse; }
.settings-table td { padding: var(--space-sm) var(--space-md); border-bottom: var(--border-subtle); font-size: 0.875rem; }
.settings-table td:first-child { color: var(--text-caption); width: 40%; }
.settings-table td:last-child { font-weight: 500; color: var(--text-body); }
.demo-banner { padding: var(--space-md); background: oklch(0.97 0.04 85); border: 1px solid oklch(0.88 0.1 85); border-radius: var(--radius-md); font-size: 0.875rem; margin-bottom: var(--space-lg); }
```

## Rules

- This page is read-only for the demo — no mutation operations
- All data is derived from existing `risks` and `suggestions` arrays — no hardcoded dummy data except for the confidentiality groups section
- NO Tailwind utilities in feature TSX
- Audit log must be derived from real mock data (approval decisions, risk dates, etc.)
