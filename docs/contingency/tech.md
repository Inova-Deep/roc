# Deep Manufacturing (DML)

## Contingency Plans Module — QHSE Technical Specification (UK)

**Version:** 1.0
**Date:** 24 Feb 2026
**Scope:** Standalone **Contingency Plans** register within the same DML QHSE app (aligned to UK terminology and spelling).

---

## 1. Purpose

Ensure DML maintains controlled, testable contingency arrangements for critical activities and credible disruption scenarios, and can demonstrate readiness through scheduled tests and retained evidence.

---

## 2. Scope

Applies to contingency planning for:

* Critical operational activities
* Supply interruptions and logistics disruption
* Equipment failure and capacity loss
* Quality incidents affecting delivery
* Environmental or safety-critical disruptions

This module provides a register of plans and a test/evidence record to support assurance.

---

## 3. Definitions

* **Contingency plan:** Documented set of actions, responsibilities, and controls to respond to a defined scenario/trigger.
* **Critical activity:** Activity whose disruption materially affects safety, quality, delivery, compliance, or business continuity.
* **Scenario/trigger:** Condition or event that initiates the contingency response.
* **Temporary quality controls:** Additional controls applied during contingency operation to maintain conformity assurance.
* **Recovery/restart criteria:** Conditions that must be met to safely return to normal operations.
* **Plan test:** Exercise or test to demonstrate plan readiness and identify gaps.
* **Evidence:** Objective proof of plan test and outcomes (records, photos, sign-offs, test results).

---

## 4. Register structure (Excel-aligned)

The module must support the following plan fields:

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

## 5. Governance, roles, and authorities

### 5.1 Visibility

* Published plans are visible organisation-wide **read-only** (unless confidentiality controls are later introduced).

### 5.2 Roles

* **Expert:** creates/maintains plans, schedules tests, records outcomes.
* **Admin:** configures reference lists (test methods, frequencies, statuses) and permissions.

Approvals are not mandated by default for contingency plans, but may be introduced later.

---

## 6. Workflow and required controls (aligned to Risk style)

### 6.1 Lifecycle states (policy)

* **Draft** → **Active** → **Monitoring** → **Archived**

Optional state (if needed later): **Suspended**.

### 6.2 Activation requirements (Draft → Active)

A plan may be activated only when the following are defined:

* Critical activity and scenario/trigger
* Plan owner
* Response actions to reduce effect
* Responsibilities/authorities
* Internal & external communications
* Temporary quality controls
* Recovery/restart criteria
* Plan location/link
* Test frequency and next test due

### 6.3 Testing and evidence requirements

* Each plan must have a **test frequency** and **next test due** date.
* Tests must record:

  * last test date
  * test method
  * test result/evidence
  * updated next test due
* Overdue tests constitute an assurance failure and must be flagged (dashboard/reporting) until remedied.

### 6.4 Reviews

* Plans should be reviewed periodically (captured in **Last Review**).
* Reviews confirm the plan remains current, responsibilities remain valid, and triggers/actions are still credible.

---

## 7. Assurance and retention

* Retain plan records and test evidence per organisational retention policy.
* Maintain auditability of changes to plan content, test dates, and statuses.

---

## 8. Integration expectations

* Contingency test failures may generate remedial actions in the shared Actions tracker (recommended).
* Reports should include test compliance (on-time vs overdue).
