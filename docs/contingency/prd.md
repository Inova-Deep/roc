# Deep Manufacturing (DML)

## Product Requirements Document (PRD) — Contingency Plans Module

**Version:** 1.0
**Date:** 24 Feb 2026
**UK terminology:** Applied throughout.

---

## 1. Product summary

The Contingency Plans module provides a structured register of contingency arrangements for critical activities and credible disruption scenarios. It supports controlled activation, test scheduling, recording of test evidence, and prominent management of overdue tests to demonstrate operational readiness.

---

## 2. Goals

* Maintain a single register of contingency plans with clear ownership.
* Ensure every active plan has a test schedule and retained test evidence.
* Provide rapid visibility of overdue tests and assurance gaps.
* Support auditability of plan changes and test history.

---

## 3. In scope

* Contingency Plans Register (list/detail) aligned to Excel fields.
* Activation workflow (Draft → Active) with minimum required fields.
* Test scheduling fields (frequency, next due) and test recording (last test date, method, result/evidence).
* Overdue test flagging across Dashboard/Reports.
* Optional linkage to Actions for test failures (recommended for demo realism).

---

## 4. Out of scope

* Full business continuity management suite.
* Complex scenario modelling.
* Mandatory approvals for activation/closure (may be added later).

---

## 5. Users and roles

* **Viewer:** read-only access to published plans.
* **Expert:** create/edit plans, activate plans, record tests and evidence.
* **Admin:** configure reference lists (statuses, methods, frequencies) and permissions.

---

## 6. Register fields (Excel-aligned)

The module must support:

* Plan ID
* Critical Activity
* Scenario / Trigger
* Plan Owner
* Actions to reduce effect
* Responsibilities/Authorities
* Internal & External Communication
* Temporary Quality Controls
* Recovery / Restart Criteria
* Plan Location / Link
* Test Frequency
* Last Test Date
* Test Method
* Test Result / Evidence
* Next Test Due
* Status
* Last Review
* Notes

---

## 7. Workflow (similar style to Risk)

### 7.1 Lifecycle states

* Draft
* Active
* Monitoring
* Archived

Optional: Suspended.

### 7.2 Activation gate (Draft → Active)

Required fields:

* Critical activity; scenario/trigger; plan owner
* Response actions; responsibilities/authorities
* internal & external communications
* temporary quality controls
* recovery/restart criteria
* plan location/link
* test frequency; next test due

### 7.3 Test recording (operational event)

When a test is performed:

* Update last test date
* Select test method
* Record test result/evidence
* Update next test due (based on frequency; demo can simulate)

### 7.4 Overdue tests (derived rule)

* If Next Test Due is earlier than today and Status is Active/Monitoring, flag as **Overdue Test**.
* Overdue items appear prominently in Dashboard tiles, register indicators, and reports.

---

## 8. Functional requirements

### 8.1 Contingency Plans Register (list)

* Table/list view with filters:

  * status
  * plan owner
  * critical activity
  * next test due (due soon/overdue)
  * test method
* Sorting defaults:

  * overdue tests first
  * then nearest next test due
  * then status

### 8.2 Plan detail

* Plan content fields (scenario, actions, responsibilities, communications, temporary controls, recovery criteria)
* Test panel (frequency, last test date, next test due, method, result/evidence)
* Review fields (last review, notes)
* Audit timeline (demo)

### 8.3 Tests & Evidence view (optional page)

* Cross-plan schedule list of tests due/overdue.
* Quick action: “Record test” (opens plan test panel).

### 8.4 Actions integration (recommended)

* If test result indicates failures/findings, create remedial actions in the shared Actions tracker.

---

## 9. Data model (logical)

### 9.1 Entities

* ContingencyPlan
* ContingencyTestRecord (optional; in Excel fields these are flattened, but for demo this can be implemented as a simple test history list)
* EvidenceItem (optional if attachments are supported)

### 9.2 Derived fields

* Overdue test flag = (Next Test Due < today) AND (Status ∈ {Active, Monitoring}).

---

## 10. Reporting (minimum set)

* Test compliance: on-time vs overdue
* Plans by status
* Plans by critical activity category (if a taxonomy exists)

---

## 11. Acceptance criteria (high-level)

* Viewers can view the register read-only.
* Experts can create/edit and activate plans.
* Active plans cannot be activated without required fields.
* Recording a test updates last test date, method, evidence, and next due.
* Overdue tests are flagged and appear in dashboard/reporting.

---

## 12. Change log

* 2026-02-24: PRD v1.0 created; aligned to Excel fields and Risk-style workflow.
