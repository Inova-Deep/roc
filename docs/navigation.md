# DML Demo Frontend — Sidebar Information Architecture (IA)

**Purpose:** Define the sidebar links for the demo frontend (no API/DB). Data is interactive in-memory until page refresh.

**App context:** One app containing three registers/modules:

* **Risk** (primary focus for demo)
* **Opportunities** (placeholder for later)
* **Contingency Plans** (placeholder for later)

---

## 1) Global UX assumptions (Demo mode)

* Single-page app with **local in-memory state** (interactive until refresh).
* A header control allows switching the **Current Demo Role** (Viewer / Reporter / Expert / Approver / Admin).
* Sidebar items and available actions change based on the selected role.
* Footer utility: **Reset demo data** (re-initialises local state).

---

## 2) Sidebar links (agreed)

### 2.1 Dashboard

**Contains**

* KPI tiles: open by rating label (Extreme/Very high/High/Medium), overdue actions, reviews due, approvals pending.
* Mini Risk heatmap.
* “My work” list: actions due, approvals pending, reviews due.
* Quick actions: New Suggestion, New Risk, New Risk Pack.

---

### 2.2 Registers

#### A) Risk (Primary)

**Contains**

* **Risk Register**

  * Table + filters + severity chips + status/owner/review date indicators.
  * Open risk detail drawer (read-only for Viewers).
  * Create/edit modal for Experts.
  * Export (demo).
* **Risk Suggestions**

  * Intake queue with triage actions (convert / request more info / reject).
  * Reporter can view status of their own submissions.
* **Confidential Risks** *(visible to authorised roles only)*

  * List view for confidential items (hidden from non-authorised users).
  * Access scope indicator and confidentiality reason.

#### B) Opportunities (Placeholder)

**Contains (placeholder pages)**

* **Opportunity Register** (table + filters + basic scoring placeholders)
* **Opportunity Detail** (read-only placeholders)

#### C) Contingency Plans (Placeholder)

**Contains (placeholder pages)**

* **Contingency Plans Register** (list/table)
* **Tests & Evidence** (test schedule placeholders)

---

### 2.3 Approvals (Top-level)

**Contains**

* **Publish Approvals**

  * Primarily for Very high/Extreme risks.
  * Queue list + decision panel (approve/reject/request info) + audit timeline.
* **Closure Approvals**

  * For High/Very high/Extreme risks.
  * Queue list + decision panel + audit timeline.

**Design note:** This page is register-agnostic so we can later add approvals for Opportunities/Contingency without changing navigation.

---

### 2.4 Risk Packs (Top-level)

**Contains**

* **Packs List**

  * Client/project metadata, status, version, last updated.
* **Pack Builder**

  * Step flow: select closed risks → tailor per job/client → generate.
* **Templates** *(Admin-only, location can move under Admin if preferred)*

  * Template list + basic editor placeholders.

---

### 2.5 Actions

**Contains**

* Unified action tracker across Risk / Opportunities / Contingency.
* Views: My actions, Overdue, Due soon, By owner, By register.
* Action detail drawer: update status, add evidence, add notes.

---

### 2.6 Reports

**Contains**

* Risk heatmap, trends, compliance (reviews/tests), export centre (demo).

---

### 2.7 Admin

**Contains**

* Matrix configuration (Likelihood/Impact labels + cell mapping).
* Categories and reference lists (sites, processes, evidence types, etc.).
* Demo users/roles.
* Confidentiality groups and access rules.
* Template management (if not kept under Risk Packs).

---

## 3) Footer utilities

* **Demo mode indicator**
* **Reset demo data**
* Optional: “Load scenario” selector (e.g., Normal / Audit week / Incident week)
