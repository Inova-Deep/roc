# Agent: Build Dashboard

You are building the Dashboard page for the DML Risk Module.

## Before you start

Read:
- `docs/ui.md` — mandatory UI rules
- `src/types/index.ts` — RATING_LABEL_ORDER, RATING_LABEL_DISPLAY, CATEGORY_LABELS
- `src/context/AppContext.tsx` — `useApp()`, `stats`, `risks`, `navigate()`
- `src/index.css` — existing semantic classes

## What to install

```bash
npx shadcn add card badge progress separator
```

## File to create

### `src/pages/DashboardPage.tsx`

The dashboard is the first page users see. It shows a live snapshot of the risk portfolio.

---

### Section 1: KPI Cards (`kpi-grid` layout, 4 columns)

Use `.kpi-grid` and `.kpi-card` semantic classes. Each card uses `<Card>` from shadcn.

Cards to show (data from `stats`):
1. **Active Risks** — `stats.totalActive` — icon: `Shield` — neutral
2. **Overdue Actions** — `stats.overdueActions` — icon: `AlertTriangle` — critical if >0, neutral if 0
3. **Pending Approvals** — `stats.pendingPublishApprovals + stats.pendingClosureApprovals` — icon: `Clock` — warning if >0
4. **Reviews Overdue** — `stats.reviewsOverdue` — icon: `CalendarX` — critical if >0
5. **Reviews Due (7d)** — `stats.reviewsDueSoon` — icon: `Calendar` — warning if >0
6. **Total Published** — `stats.totalPublished` — icon: `CheckCircle2` — neutral

Use 3 columns on large screens, 2 on medium, 1 on mobile (via semantic class `.kpi-grid`).

---

### Section 2: Risk Heatmap (5×5 matrix)

Render the 5×5 likelihood × impact matrix as a CSS grid. Each cell shows the rating colour and the count of active/monitoring risks that fall in that cell.

Matrix layout:
- Y-axis (rows): Likelihood 5→1 (top to bottom, labelled "Almost Certain" to "Rare")
- X-axis (cols): Impact 1→5 (left to right, labelled "Insignificant" to "Severe")
- Cell colour by label: use CSS variables for rating colours (define in `:root`)
- Cell content: count of `active`/`monitoring` risks with that `inherent.likelihood` × `inherent.overallImpact`; show "–" if zero

Rating colours to add to `:root`:
```css
--rating-very-low: oklch(0.85 0.05 162);
--rating-low: oklch(0.82 0.1 145);
--rating-medium: oklch(0.88 0.14 85);
--rating-high: oklch(0.78 0.16 55);
--rating-very-high: oklch(0.7 0.18 30);
--rating-extreme: oklch(0.58 0.22 25);
```

Clicking a cell filters the register (navigate to `register` page — no filter state needed for now, just navigate).

---

### Section 3: Two-column layout (below KPIs and heatmap)

**Left column — Top Risks table:**
A `<Table>` (`dense-table` class) showing the top 8 risks sorted by inherent rating (Extreme first), then by overdue actions. Columns: Ref, Title, Category, Rating badge, Status, Next Review. Clicking a row navigates to `register-detail` with the risk ID.

**Right column — split into two cards:**

*Distribution by Rating* — horizontal bar chart using only CSS (no charting library). Each row: rating label + colour swatch + bar (width proportional to count) + count. Show all 6 labels, even if count is 0.

*Approval Queue summary* — list of risks in `pending_publish_approval` and `pending_closure_approval` status. Show risk ref, title, type (Publish/Closure), days waiting. If empty, show a success state. Clicking an item navigates to `approvals` page.

---

### Section 4: Page header

```tsx
<div className="page-header">
  <div>
    <h1 className="page-title">Dashboard</h1>
    <p className="page-subtitle">Risk portfolio overview — {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
  </div>
</div>
```

---

## Semantic classes to add to `src/index.css`

```css
.kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: var(--space-md); margin-bottom: var(--space-lg); }
.kpi-card { padding: var(--space-lg); }
.kpi-card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--space-sm); }
.kpi-card-title { font-size: 0.8125rem; font-weight: 500; color: var(--text-caption); }
.kpi-card-value { font-size: 2rem; font-weight: 700; color: var(--text-heading); line-height: 1; }
.kpi-card-change { font-size: 0.75rem; margin-top: var(--space-xs); color: var(--text-caption); }
.kpi-card-change-critical { color: var(--brand-critical); }
.kpi-card-change-warning { color: var(--brand-warning); }

.dashboard-grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-lg); }
.heatmap-grid { display: grid; grid-template-columns: auto repeat(5, 1fr); gap: 3px; }
.heatmap-cell { display: flex; align-items: center; justify-content: center; height: 48px; border-radius: var(--radius-sm); font-size: 0.875rem; font-weight: 600; cursor: pointer; }

@media (max-width: 1280px) { .kpi-grid { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 768px) { .kpi-grid { grid-template-columns: 1fr 1fr; } .dashboard-grid { grid-template-columns: 1fr; } }
```

## Rules

- NO Tailwind utility classes in feature TSX
- Badges for rating labels: create `RatingBadge` component in `src/components/shared/RatingBadge.tsx` that maps `RatingLabel` → appropriate `.badge-*` class
- All data from `useApp()` — no local dummy data
