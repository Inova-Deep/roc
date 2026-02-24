# Agent: Build Risk Detail View

You are building the Risk Detail page for the DML Risk Module. This is a multi-tab view showing all information about a single risk with role-appropriate action buttons.

## Before you start

Read:
- `docs/ui.md` — UI rules
- `src/types/index.ts` — Risk, MitigationAction, RiskReview, ApprovalDecision, all label maps
- `src/context/AppContext.tsx` — `useApp()`, `getRisk()`, `updateRisk()`, `navigate()`
- `src/components/shared/` — existing RatingBadge, StatusBadge

## What to install

```bash
npx shadcn add tabs card badge separator scroll-area alert-dialog dialog tooltip progress
```

## File to create

### `src/pages/RiskDetailPage.tsx`

Props: none (reads `view.riskId` from `useApp()`). If no risk found, show a "Risk not found" state with a back button.

---

### Header

```
← Back to Register   [RSK-0001]   [Confidential badge if applicable]
```

**Risk title** (large), category + site/area breadcrumb, owner name, raised date.

**Status lifecycle strip**: show each status as a step. Completed steps are filled, current step is highlighted, future steps are greyed. Steps:
`Draft → (Pending Publish) → Active → Monitoring → (Pending Closure) → Closed`

**Primary action buttons** (right side, role-gated):

| Role | Risk Status | Buttons available |
|------|-------------|-------------------|
| Expert | Draft | "Publish" (or "Submit for Approval" if Very High/Extreme) |
| Expert | Active | "Move to Monitoring", "Submit for Closure" (if conditions met) |
| Expert | Monitoring | "Submit for Closure" (if conditions met) |
| Approver | pending_publish_approval | "Approve Publish", "Reject" |
| Approver | pending_closure_approval | "Approve Closure", "Reject" |
| Any | closed | no primary actions |

Use `AlertDialog` for irreversible actions (publish, close, approve) with a confirm step.

Closure prerequisites check (show as checklist before allowing submission):
- Residual scoring recorded ✓/✗
- All actions completed or waived ✓/✗
- Evidence present (for Medium+) ✓/✗
- Closure notes entered ✓/✗

---

### Tabs

Use `<Tabs defaultValue="overview">` from shadcn.

#### Tab 1: Overview

Four sections in a 2-column grid:

**Description card**: full description text, existing controls.

**Scope card**: site, area, process, project (only show populated fields).

**Confidentiality card** (only if `isConfidential`): reason text, access note. Show a `Lock` icon.

**Review card**: cadence (e.g. "Every 4 weeks"), next review date (red if overdue), last reviewed date.

#### Tab 2: Assessment

Two side-by-side cards: **Inherent** and **Residual** (residual shows "Not yet recorded" if absent and risk is not closed).

Each assessment card shows:
- 5×5 matrix visual (small, 200px wide) with the scored cell highlighted
- Likelihood score + label (e.g. "3 — Moderate")
- Impact by dimension: Q / H / S / E — each as a small row with score + label
- Overall Impact (highest): bold
- **Rating badge** (large) + numeric score (L×I)

At the bottom: `<Progress>` bar showing score out of 25.

#### Tab 3: Mitigation Actions

Header row with "Add Action" button (Expert only).

For each action, render an action card:
- Title, description, assignee (avatar + name), due date (red if overdue + not complete)
- Status badge (ActionStatus)
- Evidence count chip (e.g. "2 files")
- Status change dropdown (Expert only): Draft → In Progress → Completed → Verified
- Evidence list (clickable; show as list of filenames with icon)

Empty state if no actions.

#### Tab 4: Review History

Timeline of `RiskReview` records, newest first. For each review:
- Reviewed by + date
- "Context changed?" / "Scoring update needed?" indicators
- Control effectiveness notes
- Next review date set

"Record Review" button (Expert only) — opens a `Dialog` with form:
- Context changed? (Switch)
- Scoring update needed? (Switch)
- Control effectiveness notes (Textarea)
- New actions required? (Switch)
- Next review date (Date picker)
On submit: call `updateRisk` appending to `reviews` array.

#### Tab 5: Approval History

List of `ApprovalDecision` records. Each shows:
- Type (Publish / Closure)
- Requested by + date
- Decision (Approved / Rejected / Pending) + badge
- Notes

Empty state if no approvals.

#### Tab 6: Audit Trail (Expert/Admin only)

Show a simplified timeline of state changes derived from the risk data:
- Risk raised (raisedDate)
- Each approval decision
- Each review
- Status changes (inferred from approvals and current status)

---

## Semantic classes to add to `src/index.css`

```css
.detail-header { margin-bottom: var(--space-lg); }
.detail-meta { display: flex; align-items: center; gap: var(--space-sm); flex-wrap: wrap; color: var(--text-caption); font-size: 0.875rem; margin-top: var(--space-xs); }
.status-strip { display: flex; align-items: center; gap: 0; margin: var(--space-md) 0; overflow-x: auto; }
.status-step { display: flex; align-items: center; gap: var(--space-xs); font-size: 0.75rem; padding: var(--space-xs) var(--space-sm); white-space: nowrap; }
.status-step-active { color: var(--brand-primary); font-weight: 600; }
.status-step-done { color: var(--brand-success); }
.status-step-future { color: var(--text-caption); }

.assessment-grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-lg); }
.assessment-card { }
.impact-row { display: flex; align-items: center; justify-content: space-between; padding: var(--space-xs) 0; border-bottom: var(--border-subtle); font-size: 0.875rem; }
.impact-dim { font-weight: 600; color: var(--text-caption); font-size: 0.75rem; }

.action-card { padding: var(--space-md); border: var(--border-subtle); border-radius: var(--radius-md); margin-bottom: var(--space-sm); }
.action-card-header { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-sm); }
.action-card-meta { display: flex; align-items: center; gap: var(--space-sm); font-size: 0.8125rem; color: var(--text-caption); margin-top: var(--space-xs); }

.timeline-item { display: flex; gap: var(--space-md); padding-bottom: var(--space-md); position: relative; }
.timeline-dot { width: 10px; height: 10px; border-radius: var(--radius-full); background: var(--brand-primary); flex-shrink: 0; margin-top: 4px; }
.timeline-content { flex: 1; }
.timeline-date { font-size: 0.75rem; color: var(--text-caption); }
```

## Rules

- Role-gate every action button — check `currentUser.role` from `useApp()`
- `updateRisk` for all state transitions (status, reviews, etc.) — no local state for risk data
- Show confidential badge prominently; non-authorised users (Viewer/Reporter) who somehow reach this page see a "You do not have access to this risk" message
- Use `toast.success / toast.error` for action feedback
