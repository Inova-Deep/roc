# Dashboard — Implementation Plan

**File to create:** `src/pages/DashboardPage.tsx`
**Shared components:** `src/components/shared/RatingBadge.tsx`, `src/components/shared/StatusBadge.tsx`
**CSS additions:** `src/index.css` (heatmap, dashboard grid, distribution bar, queue item classes)

---

## 1. Install

```bash
npx shadcn add card progress
```

Badge, separator, tooltip already installed.

---

## 2. Page layout (top to bottom)

```
┌──────────────────────────────────────────────────┐
│  Page Header                                     │
│  "Dashboard"  ·  24 February 2026                │
├──────────────────────────────────────────────────┤
│  KPI Cards  ·  3 × 2 grid                        │
│  [Active Risks] [Overdue Actions] [Approvals]    │
│  [Reviews OD]   [Reviews Due 7d]  [Published]    │
├──────────────────────────────────────────────────┤
│  5×5 Risk Heatmap  (full-width card)              │
├───────────────────────────┬──────────────────────┤
│  Top Risks  (2/3 width)   │  Right column (1/3)  │
│  Table — top 8 by rating  │  Rating distribution │
│  Ref · Title · Cat ·      │  ──────────────────  │
│  Rating · Status ·        │  Approval queue      │
│  Next Review              │  (pending items)     │
└───────────────────────────┴──────────────────────┘
```

---

## 3. KPI Cards

**Source:** `stats` from `useApp()`

| # | Title | Value | Icon | State |
|---|-------|-------|------|-------|
| 1 | Active Risks | `stats.totalActive` | `Shield` | neutral |
| 2 | Overdue Actions | `stats.overdueActions` | `AlertTriangle` | critical if >0 |
| 3 | Pending Approvals | `stats.pendingPublishApprovals + stats.pendingClosureApprovals + stats.pendingOpportunityClosureApprovals` | `Clock` | warning if >0 |
| 4 | Reviews Overdue | `stats.reviewsOverdue` | `CalendarX` | critical if >0 |
| 5 | Reviews Due (7d) | `stats.reviewsDueSoon` | `Calendar` | warning if >0 |
| 6 | Total Published | `stats.totalPublished` | `CheckCircle2` | neutral |

**Responsive:** `repeat(3, 1fr)` → `repeat(2, 1fr)` ≤1280px → `1fr` ≤768px.

Card anatomy:
```
┌──────────────────────────┐
│  Active Risks  [Shield]  │
│  12                      │
│  risks in the register   │
└──────────────────────────┘
```
- Icon colour: `--text-caption` neutral, `--brand-critical` if state=critical, `--brand-warning` if state=warning
- Value colour: `--text-heading` neutral, `--brand-critical` / `--brand-warning` to match state
- Small descriptor line in `--text-caption`

---

## 4. Risk Heatmap

### Data
Filter `risks` where `status === 'active' || status === 'monitoring'`.
Build a `counts[L][I]` lookup: `risk.inherent.likelihood` × `risk.inherent.overallImpact`.

### Rendering
```
                    I M P A C T
          Insig.  Minor  Sig.  Major  Severe
Almost  │ [VL]   [VL]   [L]   [L]   [M]
Certain │
Likely  │ [L]    [M]    [H]   [H]   [VH]
        │
Moderate│ [L]    [L]    [M]   [H]   [H]
        │
Unlikely│ [VL]   [L]    [L]   [M]   [M]
        │
Rare    │ [VL]   [VL]   [L]   [L]   [M]
```

Cell shows: count (or `–` if 0). Click → `navigate({ page: 'register' })`.

### Cell background colours

| Label | Background | Text |
|-------|-----------|------|
| very_low | `oklch(0.91 0.07 162)` | `oklch(0.32 0.14 162)` |
| low | `oklch(0.86 0.11 145)` | `oklch(0.28 0.14 145)` |
| medium | `oklch(0.93 0.12 88)` | `oklch(0.42 0.18 85)` |
| high | `oklch(0.86 0.15 58)` | `oklch(0.38 0.22 55)` |
| very_high | `oklch(0.78 0.18 32)` | `oklch(0.35 0.22 30)` |
| extreme | `oklch(0.52 0.22 25)` | `oklch(1 0 0)` |

### Layout structure
```
heatmap-wrapper
  heatmap-body (flex row)
    heatmap-y-labels (96px column)   ← "Almost Certain" … "Rare"
    heatmap-main (flex-column)
      heatmap-rows (5 rows × 5 cells, each row is CSS grid repeat(5,1fr))
      heatmap-x-labels (CSS grid repeat(5,1fr)) ← "Insignificant" … "Severe"
```

Axis legends:
- Left of y-labels: vertical rotated text "LIKELIHOOD"
- Below x-labels: "IMPACT" centred

---

## 5. Top Risks table (left 2/3)

**Source:** `risks` filtered to `active | monitoring | pending_closure_approval`, sorted by `RATING_LABEL_RANK` desc, then `nextReviewDate` asc. Take top 8.

**Columns:**

| Column | Detail |
|--------|--------|
| Ref | `referenceNo` — monospace `.ref-number` |
| Title | truncated at 45 chars |
| Category | `CATEGORY_LABELS[risk.category]` |
| Rating | `<RatingBadge label={risk.inherent.label} />` |
| Status | `<StatusBadge status={risk.status} />` |
| Next Review | date string — `.badge-critical` if overdue |

Click row → `navigate({ page: 'register-detail', riskId: risk.id })`.

---

## 6. Rating Distribution (right column, top card)

**Source:** `stats.byRating` — keyed by `RatingLabel`, values are counts.

Render in `RATING_LABEL_ORDER` (Extreme first). For each row:
```
Extreme  ████████████████████ 3
Very High ████████████ 2
High      ██████ 1
Medium    ██ 0
Low       ─ 0
Very Low  ─ 0
```

Bar width = `(count / maxCount) * 100%` clamped to 0 if maxCount = 0.
Bar colour = same oklch backgrounds as heatmap (inline style).
If all zero, show empty state text.

---

## 7. Approval Queue (right column, bottom card)

**Source:** `risks` filtered to `pending_publish_approval | pending_closure_approval`.

For each risk, find the latest `approvalDecision` with no `decidedDate` (the pending one):
```
RSK-0009  Dust Extraction…  Publish   4d
RSK-0012  COSHH Storage…    Closure   1d
```

Columns: ref · title (truncated) · type badge (Publish/Closure) · days waiting.
Click item → `navigate({ page: 'approvals' })`.

If empty: show `<CheckCircle2>` icon + "No pending approvals" success state.

---

## 8. Shared components

### `RatingBadge.tsx`
```tsx
interface RatingBadgeProps { label: RatingLabel; score?: number }
```
Maps `RatingLabel` → inline background/colour (same palette as heatmap).
Optionally appends score: "Extreme · 25".

### `StatusBadge.tsx`
```tsx
interface StatusBadgeProps { status: RiskStatus }
```

| Status | Class |
|--------|-------|
| draft | `badge badge-neutral` |
| pending_publish_approval | `badge badge-warning` |
| active | `badge badge-success` |
| monitoring | `badge badge-primary` |
| pending_closure_approval | `badge badge-warning` |
| closed | `badge badge-neutral` |
| archived | `badge badge-neutral` |

---

## 9. CSS additions to `src/index.css`

```css
/* KPI grid — 3-column for 6-card layout */
.kpi-grid { grid-template-columns: repeat(3, 1fr); }
@media (max-width: 1280px) { .kpi-grid { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 768px)  { .kpi-grid { grid-template-columns: 1fr; } }

/* Heatmap */
.heatmap-wrapper        { padding: var(--space-md) var(--space-lg) var(--space-lg); }
.heatmap-body           { display: flex; gap: var(--space-sm); align-items: flex-start; }
.heatmap-y-labels       { display: flex; flex-direction: column; width: 96px; gap: 3px; flex-shrink: 0; }
.heatmap-y-label        { height: 52px; display: flex; align-items: center; justify-content: flex-end; padding-right: var(--space-sm); font-size: 0.6875rem; color: var(--text-caption); text-align: right; line-height: 1.3; }
.heatmap-main           { flex: 1; }
.heatmap-row            { display: grid; grid-template-columns: repeat(5, 1fr); gap: 3px; margin-bottom: 3px; }
.heatmap-cell           { height: 52px; display: flex; align-items: center; justify-content: center; border-radius: var(--radius-sm); font-size: 0.9375rem; font-weight: 700; cursor: pointer; transition: filter 0.15s; }
.heatmap-cell:hover     { filter: brightness(0.92); }
.heatmap-x-labels       { display: grid; grid-template-columns: repeat(5, 1fr); gap: 3px; margin-top: var(--space-sm); }
.heatmap-x-label        { text-align: center; font-size: 0.6875rem; color: var(--text-caption); }
.heatmap-axis-tag       { font-size: 0.6875rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-caption); margin-bottom: var(--space-xs); }

/* Dashboard bottom grid */
.dashboard-grid         { display: grid; grid-template-columns: 2fr 1fr; gap: var(--space-lg); align-items: start; }
.dashboard-right-col    { display: flex; flex-direction: column; gap: var(--space-lg); }

/* Rating distribution bar */
.dist-row               { display: flex; align-items: center; gap: var(--space-sm); padding: 5px 0; }
.dist-label             { width: 72px; font-size: 0.8125rem; color: var(--text-body); flex-shrink: 0; }
.dist-bar-track         { flex: 1; height: 8px; background: var(--bg-subtle); border-radius: var(--radius-full); overflow: hidden; }
.dist-bar-fill          { height: 100%; border-radius: var(--radius-full); min-width: 0; }
.dist-count             { width: 24px; text-align: right; font-size: 0.8125rem; font-weight: 600; color: var(--text-heading); flex-shrink: 0; }

/* Approval queue rows */
.queue-item             { display: flex; align-items: center; gap: var(--space-sm); padding: var(--space-sm) 0; border-bottom: var(--border-subtle); cursor: pointer; transition: opacity 0.15s; }
.queue-item:last-child  { border-bottom: none; padding-bottom: 0; }
.queue-item:hover       { opacity: 0.75; }
.queue-ref              { font-family: ui-monospace, monospace; font-size: 0.8125rem; font-weight: 600; color: var(--brand-primary); min-width: 76px; flex-shrink: 0; }
.queue-title            { flex: 1; font-size: 0.875rem; color: var(--text-body); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.queue-days             { font-size: 0.75rem; color: var(--text-caption); white-space: nowrap; flex-shrink: 0; }

@media (max-width: 1024px) { .dashboard-grid { grid-template-columns: 1fr; } }
```

---

## 10. App.tsx wiring

Replace `case 'dashboard'` placeholder with:
```tsx
case 'dashboard': return <DashboardPage />
```

---

## 11. File checklist

- [ ] `npx shadcn add card`
- [ ] `src/index.css` — update kpi-grid + add heatmap/dashboard CSS
- [ ] `src/components/shared/RatingBadge.tsx`
- [ ] `src/components/shared/StatusBadge.tsx`
- [ ] `src/pages/DashboardPage.tsx`
- [ ] `src/App.tsx` — wire dashboard case
- [ ] `npm run build` — verify clean

---

## 12. Constraints (from docs/ui.md)

- Zero Tailwind utilities in feature TSX
- No raw `<button>` — use `<Button>` from shadcn
- Light theme only — no `.dark` CSS
- All colours via CSS tokens or inline style for dynamic heatmap values only
- Icon-only buttons require `aria-label`
- UK English throughout
