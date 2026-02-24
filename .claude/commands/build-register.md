# Agent: Build Risk Register

You are building the Risk Register list page for the DML Risk Module.

## Before you start

Read:
- `docs/ui.md` — mandatory UI rules (especially table patterns)
- `src/types/index.ts` — Risk, RiskStatus, RatingLabel, CATEGORY_LABELS, STATUS_LABELS, RATING_LABEL_ORDER, RATING_LABEL_RANK
- `src/context/AppContext.tsx` — `useApp()`, `risks`, `navigate()`, `currentUser`
- Any existing shared components in `src/components/shared/`

## What to install

```bash
npx shadcn add input select checkbox dropdown-menu table badge separator popover
```

## File to create

### `src/pages/RegisterPage.tsx`

---

### Section 1: Page Header

```tsx
<div className="page-header">
  <div>
    <h1 className="page-title">Risk Register</h1>
    <p className="page-subtitle">{filteredRisks.length} risk{filteredRisks.length !== 1 ? 's' : ''} shown</p>
  </div>
  <div className="page-header-actions">
    {(currentUser.role === 'expert' || currentUser.role === 'admin') && (
      <Button onClick={() => navigate({ page: 'register-detail', riskId: 'new' })}>
        <Plus className="icon-sm" /> New Risk
      </Button>
    )}
    <Button variant="outline" onClick={handleExport} aria-label="Export CSV">
      <Download className="icon-sm" /> Export CSV
    </Button>
  </div>
</div>
```

---

### Section 2: Filter Bar

A card with a horizontal row of filters (wrap on smaller screens). All filters use `useState` for local state.

Filters:
- **Search** (`Input`) — free text search against title, referenceNo, description (debounced 300ms)
- **Status** (`Select`) — All Statuses + each RiskStatus. Hide `draft` option for Viewer role.
- **Rating** (`Select`) — All Ratings + each RatingLabel (display order: Extreme → Very Low)
- **Category** (`Select`) — All Categories + each RiskCategory using CATEGORY_LABELS
- **Site** (`Select`) — All Sites + unique sites from risks array
- **Overdue Actions** (`Checkbox`) — when checked, only show risks with at least one overdue, non-complete action
- **Reviews Overdue** (`Checkbox`) — when checked, only show risks with nextReviewDate in the past
- **Clear All** link — reset all filters

Confidential filter rule: if `currentUser.role` is `viewer` or `reporter`, exclude all `isConfidential: true` risks from the results entirely (never show them).

---

### Section 3: Risk Table

Use `<Table className="dense-table">` pattern from `docs/ui.md`.

Columns:
| Column | Notes |
|--------|-------|
| Ref | e.g. RSK-0001, monospace font |
| Title | bold; if `isConfidential` show a `Lock` icon (14px) before title |
| Category | CATEGORY_LABELS |
| Inherent Rating | `<RatingBadge>` component |
| Status | `<StatusBadge>` component |
| Owner | user initials avatar + name |
| Actions | overdue count badge (critical) / total count |
| Next Review | date formatted as DD MMM YYYY; red if overdue |
| Actions col | dropdown: View, Edit (expert+), ... |

**Sorting**: clicking column headers (Ref, Rating, Status, Next Review) toggles asc/desc. Default sort: Inherent Rating descending (Extreme first), then by referenceNo.

**Row click**: navigate to `{ page: 'register-detail', riskId: risk.id }`.

**Empty state**: if no risks match filters, show a centred message with an `AlertCircle` icon.

---

### Section 4: `src/components/shared/StatusBadge.tsx`

Map `RiskStatus` → badge class:
- `draft` → `badge-neutral`
- `pending_publish_approval` → `badge-warning`
- `active` → `badge-success`
- `monitoring` → `badge-primary`
- `pending_closure_approval` → `badge-warning`
- `closed` → `badge-neutral`
- `archived` → `badge-neutral`

### Section 5: Export CSV

`handleExport` builds a CSV string from filtered risks (ref, title, category, inherent rating, status, owner, next review date) and triggers a browser download. Use `Blob` + `URL.createObjectURL`. Never export confidential risks to users who don't have access.

---

## Semantic classes to add to `src/index.css`

```css
.page-header-actions { display: flex; align-items: center; gap: var(--space-sm); }
.filter-bar { display: flex; flex-wrap: wrap; gap: var(--space-sm); align-items: flex-end; padding: var(--space-md); margin-bottom: var(--space-lg); }
.filter-bar-checkboxes { display: flex; align-items: center; gap: var(--space-lg); padding-top: var(--space-xs); }
.data-card { background: var(--bg-surface); border: var(--border-subtle); border-radius: var(--radius-lg); }
.data-card-header { display: flex; align-items: center; justify-content: space-between; padding: var(--space-md) var(--space-lg); border-bottom: var(--border-subtle); }
.data-card-title { font-size: 0.9375rem; font-weight: 600; color: var(--text-heading); }
.data-card-content { padding: 0; }
.ref-cell { font-family: monospace; font-size: 0.8125rem; color: var(--text-caption); white-space: nowrap; }
.overdue-date { color: var(--brand-critical); font-weight: 500; }
.lock-icon { display: inline-flex; align-items: center; gap: 4px; }
```

## Rules

- NO Tailwind utility classes in feature TSX
- Confidentiality filter is mandatory — Viewer/Reporter must never see confidential risks
- Export must respect confidentiality
- Use shared `RatingBadge` and `StatusBadge` components
