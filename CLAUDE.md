# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is the **DML App** — a three-module frontend for Deep Manufacturing (UK-based manufacturing organisation). UK spelling and terminology apply throughout. It is a demo app with no backend; all state is in-memory React context (resets on page refresh).

**Three modules (all fully specified):**
1. **Risk Register** — primary focus; fully specified; build commands ready
2. **Opportunity Register** — fully specified; scoring F×B (1–25); build command ready
3. **Contingency Plan Register** — fully specified; overdue test tracking; build command ready

Key docs to read before working on any feature:
- [`docs/ui.md`](docs/ui.md) — **mandatory UI rules** (single source of truth for all UI)
- [`docs/navigation.md`](docs/navigation.md) — agreed sidebar information architecture
- [`docs/risk/prd.md`](docs/risk/prd.md) — Risk module product requirements
- [`docs/risk/tech.md`](docs/risk/tech.md) — Risk module technical spec
- [`docs/opportunity/prd.md`](docs/opportunity/prd.md) and [`docs/opportunity/tech.md`](docs/opportunity/tech.md) — Opportunity module spec
- [`docs/contingency/prd.md`](docs/contingency/prd.md) and [`docs/contingency/tech.md`](docs/contingency/tech.md) — Contingency Plans spec

## Commands

```bash
npm run dev        # Start Vite dev server with HMR
npm run build      # TypeScript type-check + Vite production build
npm run lint       # ESLint
npm run preview    # Preview production build locally
```

### Adding shadcn components

```bash
npx shadcn add <component>   # e.g. npx shadcn add button input table sheet
```

Components are added to `src/components/ui/`. Config: `components.json` (style: `new-york`, base: `neutral`, icons: `lucide`).

## Architecture

**Stack:** React 19 + TypeScript + Vite + Tailwind CSS v4 + shadcn/ui (new-york style)

**Path alias:** `@/` → `src/`

**Navigation:** State-based (no router). `AppView = { page: AppPage, riskId?, packId?, opportunityId?, contingencyId? }` stored in `AppContext`. Call `navigate(view)` to change pages.

**State:** All data in `AppContext` (risks, suggestions, packs, opportunities, contingencyPlans). Mutations via `addRisk`, `updateRisk`, `addOpportunity`, `updateOpportunity`, `addContingencyPlan`, `updateContingencyPlan`, etc. Resets on page refresh. `resetData()` restores original mock data.

**CSS architecture:** Design tokens in `:root` in `src/index.css`. All app styling uses semantic class names — never Tailwind utilities in feature TSX. Light theme only.

## Sidebar IA (from `docs/navigation.md`)

```
Dashboard
Registers
  [Risk]
    Risk Register
    Risk Suggestions       (badge: received count)
    Confidential Risks     (Expert / Approver / Admin only)
  [Opportunities]
    Opportunity Register
  [Contingency Plans]
    Contingency Plans
Approvals                  (register-agnostic; badge: pending count across Risk + Opportunity)
Risk Packs
Actions                    (unified cross-register tracker)
Reports
[System]
  Admin                    (Admin only)

Footer: Role switcher · Reset Demo Data · "Demo mode" label
```

## Non-Negotiable UI Rules (from `docs/ui.md`)

1. **shadcn components only** for interactive elements — never raw `<button>`, `<input>`, `<select>`, `<textarea>`, `<dialog>` in feature code
2. **Zero Tailwind utility classes in feature TSX** — all app styles are semantic class names in `src/index.css`; Tailwind utilities only inside `src/components/ui/`
3. **Light theme only** — no `.dark` class, no `prefers-color-scheme: dark`, no dark mode variables
4. **Design tokens** — all visual values from CSS custom properties in `:root`; no magic numbers
5. **Accessibility** — icon-only buttons require `aria-label`; keyboard navigation must work

## Key source files

| File | Purpose |
|------|---------|
| `src/types/index.ts` | All domain types for all three modules, label maps, governance helpers |
| `src/data/mock.ts` | 16 risks, 10 opportunities, 6 contingency plans, 6 users, 5 suggestions, 2 risk packs |
| `src/context/AppContext.tsx` | Global state, `useApp()` hook, `navigate()`, `resetData()`, `stats` (all three modules) |

## Project commands (`.claude/commands/`)

Run with `/<name>` in Claude Code. Recommended build order:

1. `/build-app-shell` — three-module sidebar, header, routing, reset data, demo role switcher
2. `/build-dashboard` — KPI cards, 5×5 heatmap, top risks, approval summary
3. `/build-register` — filterable/sortable risk register with CSV export
4. `/build-risk-detail` + `/build-risk-form` — detail tabs + interactive scoring matrix form
5. `/build-suggestions` — Reporter submit + Expert triage
6. `/build-approvals` — register-agnostic Approver queues (Risk publish/closure + Opportunity closure)
7. `/build-risk-packs` + `/build-admin` — packs builder + admin config
8. `/build-opportunity` — Opportunity Register module (register, detail, form)
9. `/build-contingency` — Contingency Plans module (register, detail, form, test recording)

## Module domain summary

### Risk
- **Scoring:** 5×5 matrix — Likelihood (1–5) × max(Q/H/S/E Impact, 1–5) → 6 labels (Very Low → Extreme)
- **Lifecycle:** Draft → (Pending Publish) → Active → Monitoring → (Pending Closure) → Closed → Archived
- **Governance:** Very High/Extreme needs Approver to publish; High+ needs Approver to close
- **RBAC:** Viewer · Reporter · Expert · Approver · Admin

### Opportunity
- **Scoring:** F × B (1–25) → Low (1–5) / Medium (6–12) / High (13–25)
- **Lifecycle:** Draft → Active → In Delivery → (Pending Closure Approval for High) → Closed → Archived
- **Governance:** High category requires Approver to close; Medium requires benefit verification evidence; MOC ref mandatory if requiresMOC = true

### Contingency Plans
- **No scoring** — plans are assessed qualitatively
- **Lifecycle:** Draft → Active → Monitoring → Archived (optional: Suspended)
- **Testing:** Every active/monitoring plan has testFrequency + nextTestDue; overdue = nextTestDue < today AND status ∈ {active, monitoring}; `isTestOverdue()` helper in types
- **No mandatory approvals** — Expert creates and manages; overdue tests flagged as assurance failures
