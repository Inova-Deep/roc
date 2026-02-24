# Agent: Build Risk Suggestions Module

You are building the Risk Suggestions page — the intake mechanism for any user to raise a potential risk, and the triage interface for Experts.

## Before you start

Read:
- `docs/ui.md` — form patterns, table patterns
- `src/types/index.ts` — RiskSuggestion, SuggestionStatus, SUGGESTION_STATUS_LABELS
- `src/context/AppContext.tsx` — `useApp()`, `suggestions`, `addSuggestion()`, `updateSuggestion()`, `currentUser`

## What to install

```bash
npx shadcn add input textarea label badge card dialog select
```

## File to create

### `src/pages/SuggestionsPage.tsx`

The page has **two distinct views** depending on `currentUser.role`:

---

### View A: Reporter / Viewer — "Submit a Suggestion"

Show a simple, welcoming form card at the top, then a table of the current user's own submissions below.

**Submission form** (inside a `<Card>`):
```
Submit a Risk Suggestion
Help us manage risk — report any concern and an expert will review it.
```

Form fields:
- **What is the risk?** — `Input`, required (title)
- **Describe the risk** — `Textarea` rows=4, required (description)
- **Where is it?** — `Input`, optional (location)

Submit button: "Submit Suggestion". On success: `addSuggestion({ title, description, location })` + `toast.success("Your suggestion has been submitted. An expert will review it shortly.")` + clear form.

**My Submissions table** below the form:
Columns: Date Submitted, Title, Location, Status badge, Expert Notes (truncated)

Status badge mapping:
- `received` → `badge-neutral` ("Received")
- `needs_more_info` → `badge-warning` ("Needs More Info")
- `converted` → `badge-success` ("Accepted")
- `rejected` → `badge-neutral` ("Not Progressed")

If status is `needs_more_info`, show a highlighted info box below the row (or expand row) showing `requestedInfoDetails` and a "Add Clarification" button (for demo: just shows a toast "Clarification submitted").

---

### View B: Expert / Approver / Admin — Triage Queue

Full management view showing ALL suggestions.

**Page Header:**
```
<h1 className="page-title">Risk Suggestions</h1>
<p className="page-subtitle">N pending triage</p>
<Button>New Suggestion</Button>  {/* opens submission dialog for testing */}
```

**Filter tabs** (using `Tabs` or simple button group):
- All | Received | Needs More Info | Converted | Rejected

**Suggestions table** (`dense-table`):

Columns: Date, Submitted By (avatar + name), Title, Location, Status badge, Actions dropdown

Actions dropdown per suggestion:
- **Convert to Risk** (when status is `received` or `needs_more_info`) — opens a `Dialog` with a short form:
  - Expert notes (pre-filled with current expertNotes)
  - Confirm button → calls `updateSuggestion(id, { status: 'converted', expertNotes, convertedToRiskId: 'TBD' })` + `toast.success("Suggestion converted to a risk.")`
- **Request More Information** — opens `Dialog` with `Textarea` for the request details → calls `updateSuggestion(id, { status: 'needs_more_info', requestedInfoDetails: text })`
- **Reject** — opens `Dialog` with `Textarea` for rejection rationale → calls `updateSuggestion(id, { status: 'rejected', rejectedRationale: text, expertNotes: text })`
- **Add Expert Note** — opens `Dialog` → calls `updateSuggestion(id, { expertNotes: text })`

**Row expansion** (click on row): show full description, location, expert notes, requestedInfoDetails, rejectedRationale.

---

## Semantic classes to add to `src/index.css`

```css
.suggestion-form-card { padding: var(--space-xl); margin-bottom: var(--space-lg); }
.suggestion-form-header { margin-bottom: var(--space-lg); }
.suggestion-form-title { font-size: 1.25rem; font-weight: 600; color: var(--text-heading); margin: 0 0 var(--space-xs) 0; }
.suggestion-form-subtitle { font-size: 0.875rem; color: var(--text-caption); margin: 0; }
.info-box { background: oklch(0.96 0.02 250); border: 1px solid oklch(0.82 0.06 250); border-radius: var(--radius-md); padding: var(--space-md); margin-top: var(--space-sm); font-size: 0.875rem; }
.filter-tab-group { display: flex; gap: var(--space-xs); margin-bottom: var(--space-md); }
.filter-tab { padding: var(--space-xs) var(--space-md); border-radius: var(--radius-full); border: var(--border-strong); background: var(--bg-surface); cursor: pointer; font-size: 0.875rem; color: var(--text-body); }
.filter-tab-active { background: var(--brand-primary); color: white; border-color: var(--brand-primary); }
```

## Rules

- Reporters see only their own submissions — filter `suggestions` by `submittedById === currentUser.id`
- Experts see all suggestions
- `updateSuggestion()` is the only mutation needed (no delete)
- Use `toast.success/error` for all actions
- NO Tailwind utilities in feature TSX
