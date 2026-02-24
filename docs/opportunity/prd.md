# Deep Manufacturing (DML)

## Product Requirements Document (PRD) — Opportunities Module

**Version:** 1.0
**Date:** 24 Feb 2026
**UK terminology:** Applied throughout.

---

## 1. Product summary

The Opportunities module provides a structured register to capture, assess, prioritise, deliver, and evidence improvement opportunities. It uses a Feasibility × Benefit scoring model aligned to the agreed scales, drives delivery via action/implementation planning, and enforces evidence and approval requirements for higher-value opportunities.

---

## 2. Goals

* Create a single source of truth for improvement opportunities (no “spreadsheet sprawl”).
* Standardise prioritisation using a simple, defensible scoring method.
* Ensure Medium+ items have owners, due dates, and an implementation plan.
* Ensure Medium+ closures include evidence of benefit.
* Ensure High opportunities have additional governance via one-person closure approval.

---

## 3. In scope

* Opportunity Register (list/detail) using Excel-aligned fields.
* Scoring (Feasibility, Benefit, Score, Category).
* Implementation planning (free-text plan, aligned to the Excel field).
* Closure controls: conformity check, MOC reference (if required), benefit verification evidence.
* High closure approval via the app’s top-level Approvals area.
* Reports (pipeline by category; benefits evidenced vs pending).

---

## 4. Out of scope

* Complex financial modelling or benefit quantification frameworks.
* Opportunity-to-risk automatic conversion (may be added later).
* Multi-step change control workflow beyond capturing MOC reference.

---

## 5. Users and roles

* **Viewer:** read-only access to published opportunities.
* **Expert:** create/edit/score/manage opportunities and progress them through workflow.
* **Approver:** approve closure for High opportunities.
* **Admin:** configure reference lists and permissions.

---

## 6. Scoring model (locked)

### 6.1 Feasibility (F) (1–5)

1 Not feasible; 2 Constrained; 3 Achievable; 4 Straightforward; 5 Ready.

### 6.2 Benefit (B) (1–5)

1 Minor; 2 Low; 3 Moderate; 4 High; 5 Critical.

### 6.3 Score and category

Score = F×B (1–25)

* 1–5 Low
* 6–12 Medium
* 13–25 High

### 6.4 Minimum action requirements (by category)

* Low: record/monitor; implement if low effort and no risk to conformity.
* Medium: action plan required (owner + due date); evidence of benefit tracked.
* High: implementation plan + approval + benefits check after closure.

---

## 7. Workflow (similar to Risk)

### 7.1 Lifecycle states

* Draft
* Active
* In Delivery
* Pending Closure Approval (High only)
* Closed/Implemented
* Archived

### 7.2 Gates and rules

* Draft → Active requires: Process/Function, Description, Feasibility, Benefit, Owner.
* Medium/High require: Target Due Date and Actions/Implementation plan.
* Closure (any category) requires:

  * Date Closed/Implemented
  * Conformity Check Pass? recorded
  * If Requires MOC? = Yes, then MOC Ref required
  * Medium/High: Benefit Verification Evidence required
* High closure additionally requires Approver decision.

---

## 8. Functional requirements

### 8.1 Opportunity Register (list)

* Table view with filters:

  * Category (Low/Medium/High)
  * Status
  * Owner
  * Target due date (due soon/overdue)
  * Process/Function
  * Requires MOC?
* Sorting defaults:

  * High first
  * then overdue
  * then due date
* Export: CSV (demo), printable summary (optional)

### 8.2 Opportunity detail

* Overview and scope fields
* Scoring panel (F, B, Score, Category)
* Actions/Implementation plan (Excel-aligned free-text)
* Governance fields: Conformity Check Pass?, Requires MOC?, MOC Ref
* Benefit Verification Evidence
* Review fields: Last Review, Notes
* Audit timeline (demo)

### 8.3 Approvals integration

* High opportunities surface in top-level **Approvals → Closure Approvals** queue.
* Approver may approve or reject with required changes.

---

## 9. Data model (logical)

### 9.1 Entities

* Opportunity
* OpportunityApprovalDecision (High closure)
* OpportunityEvidenceItem (optional if you implement attachments; otherwise use free-text evidence field)

### 9.2 Calculated fields

* Opportunity Score = Feasibility × Benefit
* Category derived from score bands

---

## 10. Reporting (minimum set)

* Pipeline by Category (Low/Medium/High)
* Due/overdue by Owner
* MOC required count and status
* Benefits evidenced vs pending (Medium/High)

---

## 11. Acceptance criteria (high-level)

* Users can view the register read-only.
* Experts can create/edit and score opportunities.
* Score and category are calculated correctly.
* Medium/High cannot be closed without benefit verification evidence.
* If Requires MOC? is Yes, MOC Ref is required for closure.
* High closure cannot complete without Approver decision.

---

## 12. Change log

* 2026-02-24: PRD v1.0 created; aligned to Excel fields and agreed scoring screenshot.
