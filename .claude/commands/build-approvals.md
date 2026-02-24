# Agent: Build Approval Queues

You are building the **register-agnostic** Approval Queue page for the DML three-module QHSE app. It handles approvals across **Risk** and **Opportunity** registers in a single unified view. This is only actionable for the Approver role; other roles see it read-only.

## Before you start

Read:
- `docs/ui.md` — UI rules
- `src/types/index.ts` — Risk, ApprovalDecision, Opportunity, OpportunityApprovalDecision, RatingLabel, RATING_LABEL_DISPLAY, OPPORTUNITY_CATEGORY_LABELS
- `src/context/AppContext.tsx` — `useApp()`, `risks`, `updateRisk()`, `opportunities`, `updateOpportunity()`, `currentUser`, `stats`
- `src/components/shared/` — RatingBadge, StatusBadge

## What to install

```bash
npx shadcn add card badge dialog textarea alert-dialog tabs
```

## File to create

### `src/pages/ApprovalsPage.tsx`

---

### Page Header

```tsx
<div className="page-header">
  <div>
    <h1 className="page-title">Approval Queue</h1>
    <p className="page-subtitle">
      {totalPending} decision{totalPending !== 1 ? 's' : ''} pending across Risk and Opportunity registers
    </p>
  </div>
  {currentUser.role !== 'approver' && (
    <span className="role-notice">Viewing as read-only — Approver role required to take action</span>
  )}
</div>
```

Where `totalPending = pendingPublish.length + pendingRiskClosure.length + pendingOppClosure.length`.

---

### Tabs: "Pending Publish" | "Pending Risk Closure" | "Pending Opportunity Closure" | "Decision History"

---

#### Tab 1: Pending Publish Approvals (Risk only)

Risks in `pending_publish_approval` status.

These are Very High or Extreme risks that an Expert has submitted for approval to publish to the register.

**Empty state**: "No risks are currently awaiting publish approval." with a `CheckCircle2` icon.

**Approval card** for each risk (cards, not a table):

```
[Extreme badge]  RSK-0009 — Dust Extraction System Failure
Submitted for approval by Mike Johnson · 4 days ago
Owner: Mike Johnson · Category: Health & Safety · Site: Main Site

[Description excerpt — first 200 chars]

[Existing controls excerpt]

Actions planned: 2   Evidence: 0 files

[View Full Risk →]  |  [Approve Publish]  [Reject]
```

**Approve Publish** (Approver only):
- Opens `AlertDialog`: "Confirm: Publish {referenceNo} to the register?"
  - Optional notes textarea
  - Confirm → `updateRisk(id, { status: 'active', approvalDecisions: [...risk.approvalDecisions, newApprovalDecision] })` + `toast.success("Risk published to register.")`

**Reject** (Approver only):
- Opens `Dialog` with required `Textarea` for rejection notes
- Confirm → `updateRisk(id, { status: 'draft', approvalDecisions: [..., rejectedDecision] })` + `toast.success("Risk returned to Expert.")`

---

#### Tab 2: Pending Risk Closure Approvals

Risks in `pending_closure_approval` status (High/Very High/Extreme).

Same card layout as Tab 1 but focused on closure:
- Show residual rating
- Show closure notes
- Show evidence count per action
- Closure checklist: residual scored ✓ / all actions completed ✓ / evidence ✓ / closure notes ✓

**Approve Closure**:
- `updateRisk(id, { status: 'closed', approvalDecisions: [..., approvedClosureDecision] })` + `toast.success("Risk closed.")`

**Reject Closure** (returns to Monitoring):
- `updateRisk(id, { status: 'monitoring', approvalDecisions: [..., rejectedClosureDecision] })` + `toast.success("Closure rejected. Risk returned to Monitoring.")`

---

#### Tab 3: Pending Opportunity Closure Approvals

Opportunities in `pending_closure_approval` status (High category only — score ≥ 13).

**Empty state**: "No opportunities are currently awaiting closure approval." with a `CheckCircle2` icon.

**Opportunity approval card**:

```
[High · 20]  OPP-0006 — First Article Inspection Digitisation
Process: Quality / Inspection
Submitted for closure approval by Sarah Chen · 6 days ago
Owner: Sarah Chen · Target due: 31 Mar 2026

[Description excerpt — first 200 chars]

[Benefit Verification Evidence excerpt]

Conformity Check: Passed ✓   MOC Required: No

[View Opportunity →]  |  [Approve Closure]  [Reject]
```

**Approve Closure** (Approver only):
- Opens `AlertDialog`: "Confirm: Close {referenceNo} — {description excerpt}?"
  - Optional notes textarea
  - Confirm → `updateOpportunity(id, {
      status: 'closed',
      dateClosedImplemented: today(),
      approvalDecisions: [...opp.approvalDecisions, { id: newId(), type: 'closure', requestedById: <existing>, requestedDate: <existing>, decidedById: currentUser.id, decidedDate: today(), decision: 'approved', notes }]
    })` + `toast.success("Opportunity closed.")`

**Reject** (Approver only):
- Opens `Dialog` with required `Textarea` for rejection notes
- Confirm → `updateOpportunity(id, { status: 'in_delivery', approvalDecisions: [..., rejectedDecision] })` + `toast.success("Closure rejected. Opportunity returned to In Delivery.")`

Badge display for opportunity card: use `CategoryBadge` (score + category), `OpportunityStatusBadge`.

---

#### Tab 4: Decision History

Show all past decisions across both registers. Newest first.

Build two sub-lists (risks + opportunities) and merge+sort by `decidedDate` descending.

**Risk rows**: Date | RSK-XXXX | Title | Rating badge | Decision Type (Publish/Closure) | Decided By | Decision (Approved/Rejected) | Notes

**Opportunity rows**: Date | OPP-XXXX | Description | Category badge | Decision Type (Closure) | Decided By | Decision | Notes

Use a single flat table with a "Register" column (Risk / Opportunity) to distinguish.

Table columns: Date · Register · Reference · Title / Description · Rating / Category · Type · Decided By · Decision · Notes

---

### Non-Approver view

If `currentUser.role !== 'approver'`, hide all action buttons. Show info banner:

```
You can view the approval queue, but only Approvers can take decisions.
Switch to the Approver role using the demo switcher in the sidebar.
```

---

## Semantic classes to add to `src/index.css`

```css
.approval-card          { padding: var(--space-lg); border: var(--border-subtle); border-radius: var(--radius-lg); background: var(--bg-surface); margin-bottom: var(--space-md); }
.approval-card-header   { display: flex; align-items: flex-start; gap: var(--space-md); margin-bottom: var(--space-md); }
.approval-card-badges   { display: flex; align-items: center; gap: var(--space-sm); flex-shrink: 0; }
.approval-card-title    { font-size: 1rem; font-weight: 600; color: var(--text-heading); margin: 0 0 var(--space-xs) 0; }
.approval-card-meta     { font-size: 0.8125rem; color: var(--text-caption); }
.approval-card-excerpt  { font-size: 0.875rem; color: var(--text-body); margin: var(--space-sm) 0; border-left: 3px solid var(--border-strong); padding-left: var(--space-sm); }
.approval-card-footer   { display: flex; align-items: center; justify-content: space-between; padding-top: var(--space-md); border-top: var(--border-subtle); margin-top: var(--space-md); }
.approval-card-stats    { display: flex; gap: var(--space-lg); font-size: 0.8125rem; color: var(--text-caption); }
.approval-card-actions  { display: flex; gap: var(--space-sm); }
.closure-checklist      { display: flex; flex-direction: column; gap: var(--space-xs); font-size: 0.875rem; margin: var(--space-sm) 0; }
.closure-check-item     { display: flex; align-items: center; gap: var(--space-sm); }
.closure-check-pass     { color: var(--brand-success); }
.closure-check-fail     { color: var(--brand-critical); }
.role-notice            { font-size: 0.8125rem; color: var(--text-caption); font-style: italic; }
.info-banner            { padding: var(--space-md); background: oklch(0.96 0.02 250); border: 1px solid oklch(0.82 0.06 250); border-radius: var(--radius-md); font-size: 0.875rem; margin-bottom: var(--space-lg); }
```

---

## Sidebar badge count

The Approvals nav item badge = `stats.pendingPublishApprovals + stats.pendingClosureApprovals + stats.pendingOpportunityClosureApprovals`. This is already computed in `stats` from `AppContext.tsx`.

---

## Rules

- Approval actions are only available to `currentUser.role === 'approver'`
- Risk approvals: every decision must append an `ApprovalDecision` to `risk.approvalDecisions`
- Opportunity approvals: every decision must append an `OpportunityApprovalDecision` to `opp.approvalDecisions`; `decidedById = currentUser.id`, `decidedDate = today()`
- Use `toast.success/error` for all feedback
- Navigate to detail view when "View Full Risk →" or "View Opportunity →" is clicked
- Import `CategoryBadge` and `OpportunityStatusBadge` from `src/components/opportunity/`
- Import `RatingBadge` and `StatusBadge` from `src/components/shared/`
- UK English spelling throughout
