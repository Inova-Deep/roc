# DML QHSE App — Full Implementation Plan

**App:** Deep Manufacturing Ltd — three-module QHSE demo (Risk · Opportunities · Contingency Plans)
**Stack:** React 19 · TypeScript · Vite · Tailwind CSS v4 · shadcn/ui (new-york, neutral, lucide)
**State:** React Context only — no backend, resets on refresh
**Status at time of writing:** App shell complete. All foundation files (types, mock data, context) complete.

---

## Foundation (already built)

| File | Status |
|------|--------|
| `src/types/index.ts` | ✅ Complete — all three modules |
| `src/data/mock.ts` | ✅ Complete — 16 risks, 10 opportunities, 6 contingency plans |
| `src/context/AppContext.tsx` | ✅ Complete — CRUD + stats for all three modules |
| `src/components/layout/AppShell.tsx` | ✅ Complete |
| `src/components/layout/AppSidebar.tsx` | ✅ Complete |
| `src/components/layout/AppHeader.tsx` | ✅ Complete |
| `src/components/shared/PlaceholderPage.tsx` | ✅ Complete |
| `src/index.css` | ✅ Complete — design tokens + semantic classes |

---

## Build Order

```
Step 1  Dashboard
Step 2  Risk Register (table + filters)
Step 3  Risk Detail + Risk Form
Step 4  Risk Suggestions
Step 5  Approvals (register-agnostic)
Step 6  Risk Packs
Step 7  Admin
Step 8  Opportunity Register
Step 9  Contingency Plans
```

---

## Step 1 — Dashboard

**File:** `src/pages/DashboardPage.tsx`

### 1.1 Install

```bash
npx shadcn add card
```

### 1.2 Shared components to create

#### `src/components/shared/RatingBadge.tsx`
Maps `RatingLabel` → coloured badge with optional score.

| Label | Background | Text |
|-------|-----------|------|
| very_low | `oklch(0.91 0.07 162)` | `oklch(0.32 0.14 162)` |
| low | `oklch(0.86 0.11 145)` | `oklch(0.28 0.14 145)` |
| medium | `oklch(0.93 0.12 88)` | `oklch(0.42 0.18 85)` |
| high | `oklch(0.86 0.15 58)` | `oklch(0.38 0.22 55)` |
| very_high | `oklch(0.78 0.18 32)` | `oklch(0.35 0.22 30)` |
| extreme | `oklch(0.52 0.22 25)` | `oklch(1 0 0)` |

Inline style for the background/colour (dynamic, not Tailwind).

#### `src/components/shared/StatusBadge.tsx`
Maps `RiskStatus` → semantic `.badge-*` class.

| Status | Class |
|--------|-------|
| draft | `badge badge-neutral` |
| pending_publish_approval | `badge badge-warning` |
| active | `badge badge-success` |
| monitoring | `badge badge-primary` |
| pending_closure_approval | `badge badge-warning` |
| closed | `badge badge-neutral` |
| archived | `badge badge-neutral` |

### 1.3 Dashboard layout

```
Page header
KPI Grid (3 cols × 2 rows)
  Active Risks · Overdue Actions · Pending Approvals
  Reviews Overdue · Reviews Due 7d · Total Published
5×5 Risk Heatmap (full-width card)
  Y-axis: Likelihood 5→1 (Almost Certain → Rare)
  X-axis: Impact 1→5 (Insignificant → Severe)
  Cells: count of active/monitoring risks; click → register page
Two-column grid (2fr + 1fr)
  Left: Top Risks table (top 8, sorted by rating desc)
  Right: Rating Distribution (CSS bars) + Approval Queue
```

### 1.4 KPI cards

Source: `stats` from `useApp()`.
Icons from lucide-react. State (neutral / warning / critical) drives icon and value colour.

| Card | Source | State trigger |
|------|--------|---------------|
| Active Risks | `stats.totalActive` | neutral |
| Overdue Actions | `stats.overdueActions` | critical if >0 |
| Pending Approvals | sum of 3 approval stats | warning if >0 |
| Reviews Overdue | `stats.reviewsOverdue` | critical if >0 |
| Reviews Due (7d) | `stats.reviewsDueSoon` | warning if >0 |
| Total Published | `stats.totalPublished` | neutral |

### 1.5 Heatmap

Build `counts[L][I]` from `risks.filter(r => r.status === 'active' || r.status === 'monitoring')`.
Cell colour from `RISK_MATRIX[L][I]` mapped to oklch values above.
Hover: `filter: brightness(0.92)`. Click: `navigate({ page: 'register' })`.

### 1.6 Top Risks table

Filter: `active | monitoring | pending_closure_approval`. Sort: `RATING_LABEL_RANK` desc → `nextReviewDate` asc. Take top 8.
Columns: Ref · Title (45-char truncate) · Category · `<RatingBadge>` · `<StatusBadge>` · Next Review (red if overdue).
Click row → `navigate({ page: 'register-detail', riskId: risk.id })`.

### 1.7 Rating Distribution

Horizontal CSS bars. Source: `stats.byRating`. Show all 6 labels (Extreme first). Bar fill colour matches heatmap palette.

### 1.8 Approval Queue

Source: `risks.filter(r => r.status === 'pending_publish_approval' || r.status === 'pending_closure_approval')`.
Columns: ref · title · type badge (Publish/Closure) · days waiting (derived from latest pending `requestedDate`).
Click → `navigate({ page: 'approvals' })`. Empty state: CheckCircle2 + "No pending approvals".

### 1.9 New CSS classes for `src/index.css`

```css
/* kpi-grid updated to 3-col for 6 cards */
/* heatmap-wrapper, heatmap-body, heatmap-y-labels, heatmap-y-label */
/* heatmap-main, heatmap-row, heatmap-cell, heatmap-x-labels, heatmap-x-label */
/* dashboard-grid (2fr 1fr), dashboard-right-col */
/* dist-row, dist-label, dist-bar-track, dist-bar-fill, dist-count */
/* queue-item, queue-ref, queue-title, queue-days */
```

---

## Step 2 — Risk Register

**File:** `src/pages/RegisterPage.tsx`

### 2.1 Install

```bash
npx shadcn add table input label popover command
```

### 2.2 Layout

```
Page header: "Risk Register" · subtitle showing count
Filter row: Status · Rating · Category · Owner · Search input
Summary chips: Extreme N · Very High N · High N (counts of active/monitoring)
Table (dense-table class)
Pagination or "showing N of M" (no full pagination needed for demo — just show all)
```

### 2.3 Filters

| Filter | Type | Options |
|--------|------|---------|
| Status | pill toggle | All / Active / Monitoring / Pending / Draft / Closed / Archived |
| Rating | select | All / Extreme / Very High / High / Medium / Low / Very Low |
| Category | select | All + each CATEGORY_LABELS value |
| Owner | select | All + each user name |
| Search | text input | filters on title, referenceNo, description |

Default: hide `draft` and `archived` (show active, monitoring, pending_*).
Confidential risks: hidden if `currentUser.role === 'viewer' || currentUser.role === 'reporter'`.

### 2.4 Table columns

| Column | Notes |
|--------|-------|
| Ref | `referenceNo` — `.ref-number` monospace, click navigates to detail |
| Title | truncated ~60 chars; lock icon if confidential (authorised view only) |
| Category | `CATEGORY_LABELS[risk.category]` |
| Rating | `<RatingBadge label={risk.inherent.label} score={risk.inherent.score} />` |
| Owner | user name |
| Status | `<StatusBadge status={risk.status} />` |
| Actions | count (completed/total) — amber if overdue actions |
| Next Review | date — red badge "OVERDUE" if past |
| View | ghost icon button |

Default sort: `RATING_LABEL_RANK` desc → `nextReviewDate` asc.
Column headers clickable to toggle sort asc/desc.

### 2.5 RBAC

- `expert | approver | admin`: see "New Risk" button top-right
- `viewer | reporter`: no action buttons visible
- Confidential risks: only `expert | approver | admin` can see rows with `isConfidential: true`

### 2.6 New CSS classes

```css
/* filter-pill: pill-style toggle button group */
/* summary-chip: small stat chip */
/* table-overdue: red date text */
```

---

## Step 3 — Risk Detail + Risk Form

**Files:**
- `src/pages/RiskDetailPage.tsx`
- `src/components/risk/RiskFormSheet.tsx`

### 3.1 Install

```bash
npx shadcn add tabs textarea calendar popover dialog
```

### 3.2 Risk Detail layout

```
Back breadcrumb  |  RSK-0001 — Machine Guarding Failure

[Overview] [Assessment] [Actions] [Reviews] [Approvals] [Audit]
                                                             ← tabs (left 2/3)

                  Status lifecycle strip                    ← sidebar (right 1/3)
                  Current: Active
                  Action buttons (role-gated)
                  Owner / raised by / modified date
```

#### Tab 1: Overview
Description · Category · Site/Area/Process · Owner · Existing Controls · Confidential flag (if authorised).

#### Tab 2: Assessment
Two side-by-side score cards: Inherent and Residual.
Each card: Likelihood (label + score) · Q/H/S/E impact sliders (display only or interactive) · Overall Impact · Rating badge.
If residual not yet scored: greyed-out card "Residual scoring required to close."

#### Tab 3: Actions
Table of `MitigationAction[]`.
Columns: Title · Assignee · Due Date · Status · Evidence (file count) · Actions (edit/view).
Each row expandable to show full description and evidence list.
Add Action button (Expert only, active/monitoring risks).
Evidence attachment: demo — store filename only (no real upload), show list.

#### Tab 4: Reviews
Timeline list of `RiskReview[]`. Each entry: Date · Reviewed By · Context changed? · Notes · Next review set.
"Record Review" button (Expert, active/monitoring).

#### Tab 5: Approvals
Show all `approvalDecisions[]`. Each card: Type (Publish/Closure) · Requested By · Date · Decision (Approved/Rejected/Pending) · Notes.
For Approver with pending decision: inline Approve / Reject (same as Approvals page but accessible here too).

#### Tab 6: Audit
Read-only list of status changes (derived from approvalDecisions + current status). Expert/Approver/Admin only.

### 3.3 Sidebar action buttons

| Role | Status | Actions available |
|------|--------|------------------|
| Expert | Draft | Edit, Publish (Low/Med/High), Submit for Approval (Very High/Extreme) |
| Expert | Active | Edit, Move to Monitoring, Request Closure (High+) |
| Expert | Monitoring | Edit, Request Closure |
| Expert | Pending* | View only |
| Expert | Closed | Archive |
| Approver | Pending Publish | Approve Publish / Reject |
| Approver | Pending Closure | Approve Closure / Reject Closure |

All transitions use `updateRisk()` + `toast.success/error`.

### 3.4 Risk Form Sheet (`RiskFormSheet.tsx`)

A `<Sheet>` panel, 680px wide, for create and edit.

Fields:
1. Title — Input, required
2. Description — Textarea, required
3. Category — Select (CATEGORY_LABELS), required
4. Site — Input, required
5. Area / Process / Project — Inputs, optional
6. Owner — Select (users), required
7. Existing Controls — Textarea, required
8. Inherent assessment — 5×5 matrix UI:
   - Likelihood: 1–5 radio cards
   - Q / H / S / E impact: 1–5 each (can use compact selects)
   - Live rating preview (computed from RISK_MATRIX)
9. Confidential toggle + reason + access scope (Expert/Admin only)
10. Review cadence — Select (preset defaults per rating, overridable)
11. Next Review Date — DatePicker

Validation before publish: all required fields + at least one action or existing controls.
On save: `addRisk()` or `updateRisk()`. Toast. Navigate to detail.

### 3.5 New CSS classes

```css
/* score-card, score-card-header, score-card-value */
/* matrix-selector (5-cell radio grid for likelihood/impact) */
/* action-row, action-row-overdue */
/* review-timeline, review-entry */
/* lifecycle-step (already defined) */
```

---

## Step 4 — Risk Suggestions

**File:** `src/pages/SuggestionsPage.tsx`

### 4.1 Install

No new shadcn needed (dialog + textarea already installed).

### 4.2 Layout

Dual view based on role:
- **Reporter view**: "My Submissions" table + "New Suggestion" button
- **Expert/Admin view**: full queue with triage actions

### 4.3 Reporter view

Table: Date · Title · Status badge · Expert Notes (if any).
"New Suggestion" button → Sheet or Dialog with fields: Title + Description + Location (optional).
On submit: `addSuggestion()`. Toast success.

### 4.4 Expert/Admin view

Filter by status: All / Received / Needs More Info / Converted / Rejected.
Table: Date · Title · Submitted By · Location · Status.
Actions per row (Received only):
- **Convert to Risk** → opens RiskFormSheet pre-filled with suggestion title/description. On save: `updateSuggestion(id, { status: 'converted', convertedToRiskId: newRisk.id })`.
- **Request More Info** → Dialog with required textarea. `updateSuggestion(id, { status: 'needs_more_info', requestedInfoDetails })`.
- **Reject** → Dialog with required textarea. `updateSuggestion(id, { status: 'rejected', rejectedRationale })`.

### 4.5 New CSS classes

```css
/* suggestion-card (if using card layout instead of table) */
```

---

## Step 5 — Approvals (register-agnostic)

**File:** `src/pages/ApprovalsPage.tsx`

### 5.1 Install

```bash
npx shadcn add tabs
```

### 5.2 Layout

```
Page Header: "Approval Queue" · N decisions pending across Risk and Opportunity registers
[Non-approver info banner if role !== 'approver']

Tabs:
  Pending Publish (Risk)         ← badge: count
  Pending Risk Closure           ← badge: count
  Pending Opportunity Closure    ← badge: count
  Decision History
```

### 5.3 Approval card (shared layout)

```
[Rating/Category badge]  RSK-0009 — Dust Extraction System Failure
Submitted by Mike Johnson · 4 days ago
Owner: Mike Johnson · Category: Health & Safety

[Description excerpt — 200 chars]
[Existing controls excerpt]

Actions planned: 2   Evidence: 0 files

[View Full Risk →]    [Approve Publish]  [Reject]
```

### 5.4 Tab 1: Pending Publish (Risk)

`risks.filter(r => r.status === 'pending_publish_approval')`.
**Approve Publish**: AlertDialog → `updateRisk(id, { status: 'active', approvalDecisions: [..., approvedDecision] })`. Toast.
**Reject**: Dialog (required notes textarea) → `updateRisk(id, { status: 'draft', approvalDecisions: [..., rejectedDecision] })`. Toast.

### 5.5 Tab 2: Pending Risk Closure

`risks.filter(r => r.status === 'pending_closure_approval')`.
Same card but additionally shows:
- Residual rating badge
- Closure notes
- Closure checklist: residual scored ✓/✗ · actions completed ✓/✗ · evidence ✓/✗ · notes ✓/✗

**Approve Closure**: `updateRisk(id, { status: 'closed', approvalDecisions: [...] })`.
**Reject Closure**: `updateRisk(id, { status: 'monitoring', approvalDecisions: [...] })`.

### 5.6 Tab 3: Pending Opportunity Closure

`opportunities.filter(o => o.status === 'pending_closure_approval')`.
Card shows: `<CategoryBadge>` + description + owner + due date + benefit verification evidence excerpt + conformity/MOC check.
**Approve**: `updateOpportunity(id, { status: 'closed', dateClosedImplemented: today(), approvalDecisions: [...] })`.
**Reject**: `updateOpportunity(id, { status: 'in_delivery', approvalDecisions: [...] })`.

### 5.7 Tab 4: Decision History

Merge all `risk.approvalDecisions` (with decidedDate) and `opportunity.approvalDecisions` (with decidedDate).
Sort by `decidedDate` desc.
Single flat table: Date · Register · Ref · Title · Rating/Category · Type · Decided By · Decision · Notes.

### 5.8 New CSS classes (already added in index.css)

`.approval-card`, `.approval-card-header`, `.approval-card-footer`, `.closure-checklist`, `.role-notice`, `.info-banner`.

---

## Step 6 — Risk Packs

**Files:**
- `src/pages/RiskPacksPage.tsx`
- `src/pages/RiskPackDetailPage.tsx`

### 6.1 Install

```bash
npx shadcn add dialog checkbox
```

### 6.2 Risk Packs list page

Table: Pack Name · Client · Project · Site · Document Type · Status badge · Version · Last Modified · Actions.
"New Pack" button (Expert/Admin) → Sheet with fields: name, client, project, site, document type, confidentiality level, owner.
On create: `addPack()`. Navigate to pack detail.

### 6.3 Pack Detail page

```
Pack header: name, client, project, status badge, version
[Actions: Edit, Add Risks, Simulate Export]

Items table:
  Risk Ref · Title · Rating · Applicability Notes · Job Role · Edit
  [+ Add Risks] button → opens modal to search closed risks

Tailoring panel (per item):
  Applicability notes · Job-specific responsible role ·
  Additional mitigations · Job residual assessment (optional)
```

"Simulate Export" → toast: "Export generated (demo — no real file)." Increments version.

### 6.4 RBAC

Expert/Admin: full edit. Viewer/Reporter/Approver: read-only.

---

## Step 7 — Admin

**File:** `src/pages/AdminPage.tsx`

Admin role only. Read-only for everyone else (or hidden from sidebar entirely).

### 7.1 Sections (tabs)

1. **Matrix** — display the 5×5 grid with current labels and ratings. Read-only in demo.
2. **Reference Lists** — categories, sites, processes. Display-only tables.
3. **Users & Roles** — list of demo users with role badges. "Change Role" button (for demo flavour — calls `setCurrentUser`).
4. **Audit Log** — flat list of status transitions derived from all risks' `approvalDecisions` and status. Date · Risk Ref · Event · Actor.

---

## Step 8 — Opportunity Register

**Files:**
- `src/components/opportunity/OpportunityRegister.tsx`
- `src/components/opportunity/OpportunityDetail.tsx`
- `src/components/opportunity/OpportunityFormSheet.tsx`
- `src/components/opportunity/CategoryBadge.tsx`
- `src/components/opportunity/OpportunityStatusBadge.tsx`

### 8.1 Install

No new shadcn needed (table, dialog, sheet, select, textarea, separator all already installed).

### 8.2 Register (table)

Filters: Status · Category (Low/Med/High) · Owner · Search.
Default: hide Archived.

Table columns: Opp ID · Description (80 char) · Process/Function · F · B · Score · `<CategoryBadge>` · Owner · Target Due · `<OpportunityStatusBadge>`.

Summary strip: Total Active · In Delivery · Pending Approval (warning if >0) · Closed this month.

### 8.3 Detail (two-column)

Tabs: Overview · Implementation · Approvals.
Sidebar: lifecycle strip + role-gated action buttons.

Lifecycle transitions (enforced in UI):
- Draft → Active: requires description, processFunction, F, B, ownerId
- Active → In Delivery: requires implementationPlan + targetDueDate (Medium+)
- In Delivery → Pending Closure: High only, requires benefitVerificationEvidence
- In Delivery → Closed: Low/Medium only, requires conformityCheckPass; Medium requires benefitVerificationEvidence
- Any Closed → Archived

### 8.4 Scoring display

F × B live preview. `getOpportunityCategory(score)` drives badge colour.

### 8.5 CategoryBadge

| Category | Colour |
|----------|--------|
| Low | blue outline |
| Medium | amber |
| High | red |

With score: "High · 20".

### 8.6 OpportunityStatusBadge

| Status | Colour |
|--------|--------|
| draft | muted |
| active | blue outline |
| in_delivery | indigo |
| pending_closure_approval | amber |
| closed | green |
| archived | muted |

---

## Step 9 — Contingency Plans

**Files:**
- `src/components/contingency/ContingencyRegister.tsx`
- `src/components/contingency/ContingencyDetail.tsx`
- `src/components/contingency/ContingencyFormSheet.tsx`
- `src/components/contingency/RecordTestDialog.tsx`
- `src/components/contingency/ContingencyStatusBadge.tsx`
- `src/components/contingency/TestResultBadge.tsx`

### 9.1 Register

Filters: Status · Overdue Tests (All/Overdue only) · Owner · Search.
Default: hide Archived.

**Overdue alert banner** (mandatory, assurance control):
> "{n} contingency plan{s} have overdue tests — assurance failure."
Shown only if `stats.overdueTests > 0`.

Table columns: Plan ID · Critical Activity · Scenario (70-char truncate) · Owner · Test Frequency · Last Test · Next Test Due (red + "OVERDUE" badge if `isTestOverdue(plan)`) · `<ContingencyStatusBadge>`.

Default sort: overdue first, then by nextTestDue asc.

### 9.2 Detail (two-column)

Tabs: Plan Details · Tests & Evidence · Lifecycle.
Sidebar: lifecycle strip + action buttons.

#### Tests & Evidence tab

- Next Test Due (prominent, red if overdue)
- Test Frequency + Method
- Last Test Result: `<TestResultBadge>`
- Record New Test button (Expert, active/monitoring only) → `RecordTestDialog`
- Test History table: Date · Method · Result · Evidence Notes · Tested By · Next Test Set

### 9.3 RecordTestDialog

Fields: Test Date · Test Method · Test Result · Evidence/Notes (required) · Next Test Due · Tested By.
On confirm: `updateContingencyPlan(id, { lastTestDate, testMethod, testResultEvidence, nextTestDue, testHistory: [...plan.testHistory, newRecord] })`.
**Append-only** — never modify existing records.

### 9.4 Activation (Draft → Active)

All mandatory fields must be present:
`criticalActivity, scenario, ownerId, actionsToReduceEffect, responsibilities, communications, temporaryQualityControls, recoveryRestartCriteria, testFrequency, nextTestDue`.

### 9.5 ContingencyStatusBadge

| Status | Colour |
|--------|--------|
| draft | muted |
| active | green |
| monitoring | blue outline |
| archived | muted |
| suspended | amber |

### 9.6 TestResultBadge

| Result | Colour |
|--------|--------|
| passed | green |
| passed_with_findings | amber |
| failed | red/destructive |

---

## CSS Architecture Summary

All new semantic classes go into `src/index.css`. No Tailwind utilities in feature TSX.
Tokens already defined in `:root`. Add new classes in the relevant section comment blocks.
Each step should add only classes it genuinely needs — avoid speculative additions.

---

## Global Rules (non-negotiable)

1. **shadcn only** for interactive elements — no raw `<button>`, `<input>`, `<select>`, `<textarea>`, `<dialog>`
2. **Zero Tailwind utilities in feature TSX** — semantic class names only
3. **Light theme only** — no `.dark`, no `prefers-color-scheme: dark`
4. **CSS tokens** for all colours/spacing — inline styles only for dynamic values (e.g., heatmap cell backgrounds)
5. **Accessibility** — `aria-label` on icon-only buttons, keyboard navigation
6. **UK English** throughout — colour, organisation, behaviour, realise, programme, authorised
7. **No CSV export** — focus on UI/UX
8. **All data from `useApp()`** — no local dummy data in components

---

## File Checklist (full project)

### Step 1 — Dashboard
- [ ] `npx shadcn add card`
- [ ] `src/index.css` — kpi-grid (3 col), heatmap, dashboard-grid, dist-*, queue-* classes
- [ ] `src/components/shared/RatingBadge.tsx`
- [ ] `src/components/shared/StatusBadge.tsx`
- [ ] `src/pages/DashboardPage.tsx`
- [ ] `src/App.tsx` — wire `case 'dashboard'`

### Step 2 — Risk Register
- [ ] `npx shadcn add input label`
- [ ] `src/pages/RegisterPage.tsx`
- [ ] `src/App.tsx` — wire `case 'register'` and `case 'confidential-risks'`

### Step 3 — Risk Detail + Form
- [ ] `npx shadcn add tabs textarea calendar popover dialog`
- [ ] `src/pages/RiskDetailPage.tsx`
- [ ] `src/components/risk/RiskFormSheet.tsx`
- [ ] `src/App.tsx` — wire `case 'register-detail'`

### Step 4 — Risk Suggestions
- [ ] `src/pages/SuggestionsPage.tsx`
- [ ] `src/App.tsx` — wire `case 'suggestions'`
- [ ] `src/components/layout/AppSidebar.tsx` — wire live suggestion badge count

### Step 5 — Approvals
- [ ] `npx shadcn add tabs`
- [ ] `src/pages/ApprovalsPage.tsx`
- [ ] `src/App.tsx` — wire `case 'approvals'`

### Step 6 — Risk Packs
- [ ] `npx shadcn add checkbox`
- [ ] `src/pages/RiskPacksPage.tsx`
- [ ] `src/pages/RiskPackDetailPage.tsx`
- [ ] `src/App.tsx` — wire `case 'risk-packs'` and `case 'risk-pack-detail'`

### Step 7 — Admin
- [ ] `src/pages/AdminPage.tsx`
- [ ] `src/App.tsx` — wire `case 'admin'`

### Step 8 — Opportunity Register
- [ ] `src/components/opportunity/CategoryBadge.tsx`
- [ ] `src/components/opportunity/OpportunityStatusBadge.tsx`
- [ ] `src/components/opportunity/OpportunityRegister.tsx`
- [ ] `src/components/opportunity/OpportunityDetail.tsx`
- [ ] `src/components/opportunity/OpportunityFormSheet.tsx`
- [ ] `src/App.tsx` — wire `case 'opportunity-register'` and `case 'opportunity-detail'`

### Step 9 — Contingency Plans
- [ ] `src/components/contingency/ContingencyStatusBadge.tsx`
- [ ] `src/components/contingency/TestResultBadge.tsx`
- [ ] `src/components/contingency/ContingencyRegister.tsx`
- [ ] `src/components/contingency/ContingencyDetail.tsx`
- [ ] `src/components/contingency/ContingencyFormSheet.tsx`
- [ ] `src/components/contingency/RecordTestDialog.tsx`
- [ ] `src/App.tsx` — wire `case 'contingency-register'` and `case 'contingency-detail'`
