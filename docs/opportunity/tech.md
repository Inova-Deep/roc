# Deep Manufacturing (DML)

## Opportunities Module — QHSE Technical Specification (UK)

**Version:** 1.0
**Date:** 24 Feb 2026
**Scope:** Standalone **Opportunities** register within the same DML QHSE app (aligned to UK terminology and spelling).

---

## 1. Purpose

Provide a controlled method to identify, assess, prioritise, implement, and evidence **positive improvement opportunities** across DML operations and projects, whilst maintaining traceability, accountability, and assurance that improvements do not introduce risk to conformity or compliance.

---

## 2. Scope

Applies to improvement opportunities affecting:

* Quality (conformity assurance, rework reduction)
* Delivery reliability / lead time
* Cost / efficiency
* Operational capability / resilience
* QHSE performance improvements

This module is designed to complement Risk management, but operates as its own register.

---

## 3. Definitions

* **Opportunity:** A potential improvement with positive impact if implemented.
* **Feasibility (F):** Practical achievability given capability, constraints, and dependencies.
* **Benefit (B):** Positive impact value to DML (quality/delivery/capability/cost).
* **Opportunity Score:** F×B (1–25).
* **Management of Change (MOC):** Formal change control process required where an opportunity introduces operational/process change that must be assessed and authorised.
* **Conformity check:** Confirmation that implementation does not compromise product/service conformity and any required checks have passed.
* **Benefit verification evidence:** Objective evidence demonstrating realised benefit after implementation.

---

## 4. Assessment method (must follow the agreed scale)

### 4.1 Feasibility (F) scale (1–5)

1. **Not feasible** — Not feasible with current capability/resources
2. **Constrained** — Significant constraints / major dependencies
3. **Achievable** — Achievable with planned effort/resources
4. **Straightforward** — Straightforward to implement; dependencies manageable
5. **Ready** — Ready to implement; similar improvements already achieved

### 4.2 Benefit (B) scale (positive impact) (1–5)

1. **Minor** — Small local improvement; minimal measurable benefit
2. **Low** — Small measurable benefit (efficiency/cost or minor delivery)
3. **Moderate** — Measurable improvement, rework reduction, lead time, or capability
4. **High** — Significant improvement to conformity assurance, delivery reliability, or capability/resilience
5. **Critical** — Major improvement to conformity assurance, delivery reliability, or critical capability

### 4.3 Opportunity Score and category mapping

Opportunity Score = **F×B**.

Category mapping and minimum requirements:

* **1–5: Low**

  * Minimum: *Record and monitor; implement if low effort and no risk to conformity.*
* **6–12: Medium**

  * Minimum: *Action plan required (owner + due date); track evidence of benefit.*
* **13–25: High**

  * Minimum: *Implementation plan + approval + benefits check after closure.*

---

## 5. Governance, roles, and authorities

### 5.1 Visibility

* Published opportunities are visible organisation-wide **read-only** (unless confidentiality is later introduced for opportunities).

### 5.2 Roles

* **Reporter:** May submit an opportunity proposal (optional intake queue).
* **Expert:** May create/edit, score, assign ownership, and manage delivery.
* **Approver:** Provides **one-person approval** where required.
* **Admin:** Configures reference lists, scales, and permissions.

### 5.3 Approval requirements

* **High** category opportunities require **one-person approval** before closure (and may optionally require approval before implementation if adopted later).

---

## 6. Workflow and required controls

### 6.1 Lifecycle states (policy)

* **Draft** → **Active** → **In Delivery** → (**Pending Closure Approval** for High only) → **Closed/Implemented** → **Archived**

### 6.2 Minimum data requirements

* Draft → Active requires: Description, Process/Function, Feasibility, Benefit, Owner.
* Medium+ requires: Action/Implementation plan, Target due date.

### 6.3 Evidence requirements

* **Medium and above:** Benefit verification evidence is required before closure.
* **High:** Benefit verification evidence is required and closure requires Approver approval.

### 6.4 Conformity and MOC controls

* **Conformity Check Pass?** must be recorded prior to closure.
* If **Requires MOC? = Yes**, then **MOC Ref** becomes mandatory before closure.

---

## 7. Review and monitoring

* Opportunities should have periodic review (as captured in register fields such as **Last Review**).
* At minimum, Medium/High items should be reviewed for delivery progress and benefit realisation.

---

## 8. Record retention and assurance

* Maintain an audit trail of scoring, status changes, approvals (where applicable), and evidence.
* Retain closed records and benefit evidence per organisational retention policy.

---

## 9. Excel-aligned record fields (authoritative list)

The module must support the following register fields:

* Opp ID; Date Identified; Process/Function; Opportunity Description; Feasibility (1–5); Benefit (1–5); Opportunity Score (F×B); Category (Low/Medium/High); Actions/Implementation; Owner; Target Due Date; Conformity Check Pass?; Requires MOC?; MOC Ref; Benefit Verification Evidence; Status; Date Closed/Implemented; Last Review; Notes.
