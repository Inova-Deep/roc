# Agent: Build Contingency Plans Module

You are building the **Contingency Plans** module for the DML three-module QHSE app. This is a demo app — no backend. All state lives in React context.

## Before you start

Read these files in full:
- `docs/ui.md` — mandatory UI rules (the 5 non-negotiable rules)
- `docs/contingency/tech.md` — full technical specification, lifecycle, testing rules, fields
- `src/types/index.ts` — ContingencyPlan types: `ContingencyPlan`, `ContingencyTestRecord`, `ContingencyStatus`, `TestFrequency`, `TestMethod`, `TestResult`, `isTestOverdue()`, and all label maps
- `src/context/AppContext.tsx` — `useApp()` hook: `contingencyPlans`, `addContingencyPlan()`, `updateContingencyPlan()`, `getContingencyPlan()`, `stats.overdueTests`
- `src/data/mock.ts` — 6 sample plans (CP-0001 to CP-0006) including overdue tests, current tests, draft status

## What to install

```bash
npx shadcn add table dialog sheet badge select textarea separator alert
```

---

## What to build

### 1. `src/components/contingency/ContingencyRegister.tsx`

The main page for `{ page: 'contingency-register' }`.

#### Toolbar

- **Page header**: title "Contingency Plans", subtitle showing count of active/monitoring plans + overdue test warning (red chip) if `stats.overdueTests > 0`.
- **Filters**:
  - Status filter: All / Draft / Active / Monitoring / Archived — default: hide Archived
  - Overdue Tests: All / Overdue only
  - Owner filter: All / [list of users]
  - Search: text input filtering on criticalActivity, scenario, referenceNo
- **Actions** (right): `<Button>` "New Plan" (Expert/Admin only). Opens `ContingencyFormSheet`.

#### Table columns

| Column | Notes |
|--------|-------|
| Plan ID | referenceNo — monospace, link click navigates to detail |
| Critical Activity | criticalActivity |
| Scenario / Trigger | scenario — truncated to ~70 chars |
| Owner | user name |
| Test Frequency | TEST_FREQUENCY_LABELS value |
| Last Test Date | lastTestDate |
| Next Test Due | nextTestDue — red + "OVERDUE" badge if `isTestOverdue(plan)` |
| Status | `ContingencyStatusBadge` |
| Actions | "View" icon button |

- Clicking a row navigates to `{ page: 'contingency-detail', contingencyId: plan.id }`.
- Default sort: overdue tests first, then by next test due ascending.

#### Overdue alert banner (below toolbar, above table)

If `stats.overdueTests > 0`, show a red/destructive `Alert` banner:
> "**{n} contingency plan{s} have overdue tests** — assurance failure. Tests must be completed and recorded to maintain compliance."

---

### 2. `src/components/contingency/ContingencyDetail.tsx`

The detail view for `{ page: 'contingency-detail', contingencyId }`. Full-page layout.

#### Layout: two-column (left 2/3 content, right 1/3 sidebar)

**Left — tabs:**

1. **Plan Details**
   All plan fields in a readable card layout:
   - Critical Activity and Scenario/Trigger (prominent at top)
   - Actions to reduce effect (pre-formatted text)
   - Responsibilities/Authorities
   - Internal & External Communication
   - Temporary Quality Controls
   - Recovery/Restart Criteria
   - Plan Location/Link (shown as a link if a URL, otherwise monospace text)
   - Notes

2. **Tests & Evidence**
   - **Next Test Due** prominent at top with status indicator (current / overdue).
   - **Test Frequency** + **Test Method** (current).
   - **Last Test Result** — `TestResultBadge`.
   - **Record New Test** button (Expert only, active/monitoring plans only): Opens `RecordTestDialog`.
   - **Test History table**:
     - Columns: Date | Method | Result | Evidence Notes | Tested By | Next Test Set
     - Most recent first
     - `TestResultBadge` on Result column

3. **Lifecycle**
   - Show status, last review date, raised by, raised date.
   - Status transition controls for Expert role (see sidebar).

**Right sidebar:**
- Status lifecycle strip (vertical stepper): Draft → Active → Monitoring → Archived (Suspended shown if status = suspended). Current state highlighted.
- Overdue test warning if applicable (red box).
- Action buttons based on role and status:
  - Expert: Edit Plan, Activate (Draft→Active, requires all mandatory fields — see 6.2 in tech.md), Move to Monitoring (Active→Monitoring), Archive (from Active/Monitoring), Suspend (optional).
  - Record Test button (shortcut to open `RecordTestDialog`).
- Last modified date.

---

### 3. `src/components/contingency/ContingencyFormSheet.tsx`

A `Sheet` (slide-in panel) for creating or editing a contingency plan.

#### Fields

**Plan identification:**
1. **Critical Activity** — text input, required
2. **Scenario / Trigger** — textarea, required
3. **Plan Owner** — user Select dropdown, required

**Response:**
4. **Actions to reduce effect** — textarea, required
5. **Responsibilities / Authorities** — textarea, required
6. **Internal & External Communication** — textarea, required
7. **Temporary Quality Controls** — textarea, required
8. **Recovery / Restart Criteria** — textarea, required

**Testing:**
9. **Test Frequency** — Select: Monthly / Quarterly / Bi-annually / Annually, required
10. **Next Test Due** — date input, required
11. **Test Method** — Select: Tabletop Exercise / Live Test / Walkthrough / Desktop Review / Simulation

**Other:**
12. **Plan Location / Link** — text input (optional)
13. **Notes** — textarea (optional)

Show inline hints for required fields when Draft → Active validation applies.

On submit: call `addContingencyPlan()` or `updateContingencyPlan()`. Toast success. Navigate to detail view.

---

### 4. `src/components/contingency/RecordTestDialog.tsx`

A `Dialog` (modal) for recording a completed test against a plan.

#### Fields

1. **Test Date** — date input (required, defaults to today)
2. **Test Method** — Select (required)
3. **Test Result** — Select: Passed / Passed with Findings / Failed (required)
4. **Evidence / Notes** — textarea (required — describe what was done and observed)
5. **Next Test Due** — date input (required — set the new next test date)
6. **Tested By** — user Select (required, defaults to currentUser)

On confirm: call `updateContingencyPlan()` with:
- `lastTestDate = testDate`
- `testMethod = method`
- `testResultEvidence = evidenceNotes`
- `nextTestDue = nextTestDue`
- `testHistory = [...plan.testHistory, newRecord]`

Toast success "Test recorded — {Plan ID} next test due {date}".

---

### 5. `src/components/contingency/ContingencyStatusBadge.tsx`

| Status | Colour |
|--------|--------|
| draft | secondary/muted |
| active | green |
| monitoring | blue outline |
| archived | muted |
| suspended | amber |

---

### 6. `src/components/contingency/TestResultBadge.tsx`

| Result | Colour |
|--------|--------|
| passed | green |
| passed_with_findings | amber |
| failed | red/destructive |

---

### 7. Wire up in `src/App.tsx`

Replace PlaceholderPage for contingency routes:

```tsx
case 'contingency-register': return <ContingencyRegister />
case 'contingency-detail':   return <ContingencyDetail planId={view.contingencyId!} />
```

---

## Overdue test rules (implement exactly)

```typescript
isTestOverdue(plan):
  - returns false if no nextTestDue
  - returns false if status is not 'active' or 'monitoring'
  - returns true if new Date(nextTestDue) < new Date()
```

This is already implemented as `isTestOverdue()` in `src/types/index.ts` — import and use it directly.

## Activation requirements (Draft → Active)

Before a plan can be moved to Active, ALL of the following must be present:
- criticalActivity, scenario, ownerId
- actionsToReduceEffect, responsibilities, communications
- temporaryQualityControls, recoveryRestartCriteria
- planLocationLink (optional but recommended), testFrequency, nextTestDue

Show validation errors in the form and block the "Activate" button if any are missing.

---

## Rules

- NO Tailwind utility classes in feature TSX
- NO raw `<button>` — use `<Button>` from shadcn
- Light theme only
- Use CSS custom properties from `docs/ui.md` for all colour/spacing
- UK English spelling throughout (colour, organisation, behaviour, etc.)
- The overdue alert banner is required — it is an assurance control, not a UX nicety
- `testHistory` is append-only — never modify existing records, only add new ones
