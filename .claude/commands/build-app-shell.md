# Agent: Build App Shell

You are building the main application shell for the DML three-module app (Risk · Opportunities · Contingency Plans). This is a demo app with no backend — all state lives in React context until page refresh.

## Before you start

Read these files in full:
- `docs/ui.md` — mandatory UI rules (the 5 non-negotiable rules)
- `docs/navigation.md` — the agreed sidebar information architecture
- `src/types/index.ts` — all TypeScript types, AppPage, AppView
- `src/context/AppContext.tsx` — the global state, `useApp()` hook, and navigate()

## What to install

```bash
npx shadcn add sidebar button badge separator scroll-area tooltip avatar dropdown-menu select sonner
```

## What to build

---

### 1. `src/components/layout/AppSidebar.tsx`

Use shadcn `SidebarProvider` / `Sidebar` / `SidebarContent`. Follow the IA from `docs/navigation.md` exactly.

#### Sidebar groups and items:

**Group: (no label — top)**
- Dashboard → `{ page: 'dashboard' }` — icon: `LayoutDashboard`

**Group: "Registers"**
- *Sub-label "Risk"* (visual only, not clickable)
  - Risk Register → `{ page: 'register' }` — icon: `Shield`
  - Risk Suggestions → `{ page: 'suggestions' }` — icon: `Lightbulb` — badge: count of `received` suggestions
  - Confidential Risks → `{ page: 'confidential-risks' }` — icon: `Lock` — **only show if `currentUser.role` is `expert`, `approver`, or `admin`**
- *Sub-label "Opportunities"* (visual only)
  - Opportunity Register → `{ page: 'opportunity-register' }` — icon: `TrendingUp`
- *Sub-label "Contingency Plans"* (visual only)
  - Contingency Plans → `{ page: 'contingency-register' }` — icon: `Layers`

**Group: (no label)**
- Approvals → `{ page: 'approvals' }` — icon: `CheckCircle2` — badge: total pending publish + closure approvals (warning colour if >0)
- Risk Packs → `{ page: 'risk-packs' }` — icon: `FolderOpen`
- Actions → `{ page: 'actions' }` — icon: `ListChecks` — badge: overdue action count (critical colour if >0)
- Reports → `{ page: 'reports' }` — icon: `BarChart2`

**Group: "System"**
- Admin → `{ page: 'admin' }` — icon: `Settings` — only show if `currentUser.role === 'admin'`

#### Sidebar footer (pinned to bottom):

**Demo Role Switcher**: a `Select` component listing all 6 demo users as "Name (Role)". Label: "Viewing as". On change: call `setCurrentUser(selectedUser)`.

**Reset Demo Data**: `<Button variant="outline" size="sm">Reset Demo Data</Button>` — calls `resetData()` from `useApp()`. Confirm first with a brief `AlertDialog`.

**Demo mode indicator**: small text "Demo mode · Data resets on refresh".

---

### 2. `src/components/layout/AppHeader.tsx`

Sticky 64px header:
- **Left**: Breadcrumb using `@/components/ui/breadcrumb`. Derive from `view.page`.
- **Right**: Current user initials avatar (circle with initials) + full name + role badge.

Page → breadcrumb label:
```
dashboard             → "Dashboard"
register              → "Risk Register"
register-detail       → "Risk Register" > "Risk Detail"
suggestions           → "Risk Register" > "Suggestions"
confidential-risks    → "Risk Register" > "Confidential"
opportunity-register  → "Opportunities" > "Register"
opportunity-detail    → "Opportunities" > "Detail"
contingency-register  → "Contingency Plans" > "Register"
contingency-detail    → "Contingency Plans" > "Detail"
approvals             → "Approvals"
risk-packs            → "Risk Packs"
risk-pack-detail      → "Risk Packs" > "Pack Detail"
actions               → "Actions"
reports               → "Reports"
admin                 → "Admin"
```

---

### 3. `src/components/layout/AppShell.tsx`

```tsx
<SidebarProvider defaultOpen>
  <AppSidebar />
  <SidebarInset>
    <AppHeader />
    <main className="app-main">
      <div className="app-content">{children}</div>
    </main>
  </SidebarInset>
</SidebarProvider>
```

---

### 4. Update `src/context/AppContext.tsx`

Add `resetData()` to the context:
```tsx
const resetData = useCallback(() => {
  setRisks(MOCK_RISKS)
  setSuggestions(MOCK_SUGGESTIONS)
  setPacks(MOCK_RISK_PACKS)
  setCurrentUser(MOCK_USERS[0])
  setView({ page: 'dashboard' })
  // toast.success called from caller after AlertDialog confirm
}, [])
```

Add to `AppContextValue` interface and to the provider value object.

---

### 5. Update `src/main.tsx`

```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from '@/components/ui/sonner'
import { AppProvider } from './context/AppContext'
import App from './App'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider>
      <App />
      <Toaster />
    </AppProvider>
  </StrictMode>,
)
```

---

### 6. Update `src/App.tsx`

Replace the Vite template entirely with a page router based on `view.page`:

- Pages with real implementations (built by other commands): import and render them
- Pages not yet built (Opportunity, Contingency, Actions, Reports): render `<PlaceholderPage>`
- Create `src/components/shared/PlaceholderPage.tsx` — a centred card with icon, title, description, and a "Coming Soon" badge

---

### 7. `src/components/shared/PlaceholderPage.tsx`

```tsx
interface PlaceholderPageProps {
  title: string
  description: string
  icon: React.ReactNode
  moduleName?: string // e.g. "Opportunity Register" — shown in badge
}
```

Centred layout, 64px icon (muted), title, description, "Coming Soon" badge. For Opportunity and Contingency modules add: "PRD and specifications are being prepared for this module."

---

### 8. Rewrite `src/index.css`

Remove ALL Vite default styles (logo animation, counters, etc.) and ALL `.dark` / `prefers-color-scheme: dark` blocks.

Replace `:root` with the full design token set from `docs/ui.md`. Then add these semantic layout classes:

```css
/* ── App layout ── */
.app-main      { flex: 1; overflow-y: auto; padding: var(--space-lg); }
.app-content   { max-width: 1800px; margin: 0 auto; }
.app-header    { display: flex; align-items: center; justify-content: space-between; height: 64px; padding: 0 var(--space-lg); border-bottom: var(--border-subtle); background: var(--bg-surface); position: sticky; top: 0; z-index: 10; }

/* ── Nav ── */
.nav-section-title   { font-size: 0.6875rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-caption); padding: var(--space-xs) var(--space-md); }
.nav-sub-label       { font-size: 0.6875rem; font-weight: 500; color: var(--text-caption); padding: var(--space-sm) var(--space-md) 2px; opacity: 0.7; }
.nav-item            { display: flex; align-items: center; gap: var(--space-sm); padding: var(--space-xs) var(--space-md); border-radius: var(--radius-md); color: var(--text-body); font-size: 0.875rem; cursor: pointer; width: 100%; text-align: left; background: none; border: none; transition: background 0.15s; }
.nav-item:hover      { background: var(--bg-subtle); }
.nav-item-active     { background: var(--bg-hover); color: var(--text-heading); font-weight: 500; }

/* ── Page header ── */
.page-header         { display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--space-lg); gap: var(--space-md); flex-wrap: wrap; }
.page-title          { font-size: 1.75rem; font-weight: 600; color: var(--text-heading); margin: 0; }
.page-subtitle       { font-size: 0.875rem; color: var(--text-caption); margin: 0; }
.page-header-actions { display: flex; align-items: center; gap: var(--space-sm); }

/* ── Sidebar footer ── */
.sidebar-footer      { padding: var(--space-md); border-top: var(--border-subtle); display: flex; flex-direction: column; gap: var(--space-sm); margin-top: auto; }
.demo-mode-label     { font-size: 0.6875rem; color: var(--text-caption); text-align: center; }

/* ── Shared ── */
.data-card           { background: var(--bg-surface); border: var(--border-subtle); border-radius: var(--radius-lg); }
.data-card-header    { display: flex; align-items: center; justify-content: space-between; padding: var(--space-md) var(--space-lg); border-bottom: var(--border-subtle); }
.data-card-title     { font-size: 0.9375rem; font-weight: 600; color: var(--text-heading); }
.data-card-content   { padding: 0; }
```

---

## Rules

- NO Tailwind utility classes in feature TSX
- NO raw `<button>` — use `<Button>` from shadcn
- Light theme only — delete ALL dark mode CSS
- Opportunity + Contingency sidebar items are present now but link to PlaceholderPage
- Sub-labels in the Registers group ("Risk", "Opportunities", "Contingency Plans") are visual dividers, NOT clickable nav items
