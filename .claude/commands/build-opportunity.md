# Agent: Build Opportunity Register Module

You are building the **Opportunity Register** module for the DML three-module QHSE app. This is a demo app — no backend. All state lives in React context.

## Before you start

Read these files in full:
- `docs/ui.md` — mandatory UI rules (the 5 non-negotiable rules)
- `docs/opportunity/tech.md` — full technical specification, scoring rules, lifecycle, evidence rules
- `src/types/index.ts` — Opportunity types: `Opportunity`, `OpportunityStatus`, `OpportunityCategory`, `FeasibilityScore`, `BenefitScore`, `OpportunityApprovalDecision`, and all label maps
- `src/context/AppContext.tsx` — `useApp()` hook: `opportunities`, `addOpportunity()`, `updateOpportunity()`, `getOpportunity()`
- `src/data/mock.ts` — 10 sample opportunities (OPP-0001 to OPP-0010) covering all statuses and categories

## What to install

```bash
npx shadcn add table dialog sheet badge select textarea separator progress
```

---

## What to build

### 1. `src/components/opportunity/OpportunityRegister.tsx`

The main page for `{ page: 'opportunity-register' }`.

#### Toolbar (above table)

- **Page header**: title "Opportunity Register", subtitle showing count of active/in-delivery opportunities.
- **Filters** (horizontal pill row):
  - Status filter: All / Draft / Active / In Delivery / Pending Closure / Closed / Archived — default: hide Archived
  - Category filter: All / Low / Medium / High
  - Owner filter: All / [list of users]
  - Search: text input filtering on description, referenceNo, processFunction
- **Actions** (right side): `<Button>` "New Opportunity" (Expert/Admin only). Opens `OpportunityFormSheet`.

#### Table columns

| Column | Notes |
|--------|-------|
| Opp ID | referenceNo — monospace, link click navigates to detail |
| Description | truncated to ~80 chars |
| Process / Function | processFunction |
| F | feasibility (1–5) with tooltip showing label e.g. "Achievable" |
| B | benefit (1–5) with tooltip showing label e.g. "High" |
| Score | F×B — bold |
| Category | `CategoryBadge` — Low (blue), Medium (amber), High (red) |
| Owner | user name |
| Target Due | targetDueDate — red if overdue and status is active/in_delivery |
| Status | `OpportunityStatusBadge` |
| Actions | "View" icon button |

- Clicking a row or "View" navigates to `{ page: 'opportunity-detail', opportunityId: opp.id }`.
- Table is sortable by: Score (default desc), Category, Target Due, Status.

#### Summary strip (below toolbar, above table)

Four stat chips: Total Active, In Delivery, Pending Approval (warning colour if >0), Closed (this month).

---

### 2. `src/components/opportunity/OpportunityDetail.tsx`

The detail view for `{ page: 'opportunity-detail', opportunityId }`. Use a full-page layout (not a drawer).

#### Layout: two-column (left 2/3 content, right 1/3 sidebar)

**Left — tabs:**

1. **Overview**
   - All register fields displayed in a readable card layout.
   - Score visualisation: two side-by-side score selectors (F and B) showing current values with labels, and resulting Score + Category badge prominent.
   - Conformity and MOC section: Conformity Check Pass? (yes/no/not recorded), Requires MOC? (yes/no), MOC Ref (if applicable).
   - Notes field.

2. **Implementation**
   - Implementation plan (rich text display).
   - Target Due Date with overdue indicator.
   - Benefit Verification Evidence (display only; edit via action button).

3. **Approvals**
   - Show approval decisions (type: 'closure'). Each card: who requested, when, status (pending/approved/rejected), decision notes.
   - If Approver role and a decision is pending: show Approve / Reject buttons with a notes textarea.

**Right sidebar:**
- Status lifecycle strip (vertical stepper): Draft → Active → In Delivery → Pending Closure Approval (High only, greyed for Low/Medium) → Closed/Implemented → Archived. Current state highlighted.
- Action buttons based on role and current status:
  - Expert: Edit, Move to Active (Draft→Active, requires description/process/F/B/owner), Start Delivery (Active→In Delivery, Medium+ requires implementation plan + target due), Request Closure Approval (In Delivery→Pending, High only), Close (In Delivery→Closed for Low/Medium, requires conformityCheckPass and benefitVerificationEvidence for Medium), Archive.
  - Approver: Approve Closure / Reject Closure (when status = pending_closure_approval).
- Last modified / raised by / raised date.

---

### 3. `src/components/opportunity/OpportunityFormSheet.tsx`

A `Sheet` (slide-in panel) for creating a new opportunity (and editing an existing one if `oppId` prop provided).

#### Fields

1. **Description** — textarea, required
2. **Process / Function** — text input, required
3. **Feasibility (F)** — interactive 1–5 selector (radio-style cards showing scale label) — required
4. **Benefit (B)** — interactive 1–5 selector (radio-style cards showing scale label) — required
5. **Live Score preview** — show F×B and resulting Category badge as user selects values
6. **Owner** — user Select dropdown — required (default: currentUser)
7. **Target Due Date** — date input (required for Medium+, shown with hint)
8. **Implementation Plan** — textarea (required for Medium+, shown with hint)
9. **Requires MOC?** — checkbox
10. **Notes** — textarea (optional)

On submit: call `addOpportunity()` or `updateOpportunity()`. Toast success. Navigate to detail view.

---

### 4. `src/components/opportunity/CategoryBadge.tsx`

```tsx
interface CategoryBadgeProps { category: OpportunityCategory; score?: number }
```

- **Low**: blue badge "Low (1–5)"
- **Medium**: amber badge "Medium (6–12)"
- **High**: red badge "High (13–25)"

If `score` prop provided, show score in badge: e.g. "High · 20".

---

### 5. `src/components/opportunity/OpportunityStatusBadge.tsx`

Map each `OpportunityStatus` to a shadcn `Badge` variant:

| Status | Colour |
|--------|--------|
| draft | secondary/muted |
| active | blue outline |
| in_delivery | indigo |
| pending_closure_approval | amber warning |
| closed | green |
| archived | muted |

---

### 6. Wire up in `src/App.tsx`

Replace the PlaceholderPage for `opportunity-register` and `opportunity-detail` with the real components:

```tsx
case 'opportunity-register': return <OpportunityRegister />
case 'opportunity-detail':   return <OpportunityDetail oppId={view.opportunityId!} />
```

---

## Scoring rules (implement exactly)

```
Score = feasibility × benefit     // (1–25)
Category:
  score ≤ 5   → 'low'    (badge: blue)
  score ≤ 12  → 'medium' (badge: amber)
  score ≥ 13  → 'high'   (badge: red)
```

## Lifecycle rules (enforce in UI)

| Transition | Required data | Approval required |
|-----------|---------------|-------------------|
| Draft → Active | description, processFunction, feasibility, benefit, ownerId | No |
| Active → In Delivery | implementationPlan, targetDueDate (Medium+) | No |
| In Delivery → Pending Closure Approval | High category only. benefitVerificationEvidence required | Approver |
| In Delivery → Closed | Low/Medium only. conformityCheckPass required. Medium: benefitVerificationEvidence required | No |
| Pending Closure Approval → Closed | After Approver approval decision | Approver must approve |
| Any → Archived | Must be Closed first | No |

## MOC rule

If `requiresMOC = true`, then `mocRef` must be filled before closure.

---

## Rules

- NO Tailwind utility classes in feature TSX
- NO raw `<button>` — use `<Button>` from shadcn
- Light theme only
- Use CSS custom properties from `docs/ui.md` for all colour/spacing
- Score/category is always computed client-side (never stored incorrectly) — `updateOpportunity()` recomputes on save
- UK English spelling throughout (colour, organisation, behaviour, realise, etc.)
