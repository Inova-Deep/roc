# Deep Manufacturing (DML)

## Risk Module (Standalone) — Requirements, Workflows, User Stories, and QHSE Risk Technical Specification (UK)

**Scope note:** This is a standalone module focused on **Risks only**. Opportunities are out of scope for now.

---

## 1. Recap of requirements and workflows

### 1.1 Objective

Provide an enterprise-grade way to **record, assess, mitigate, review, and close risks**, with strong governance and auditability, whilst allowing the wider organisation to **view the live Risk Register read-only**.

### 1.2 Access model (RBAC)

* **Viewer (All users):** Read-only access to published, non-confidential risks (search/filter/view/export).
* **Reporter (Any user):** Can submit **Risk Suggestions** (unpublished intake).
* **Expert:** Can triage suggestions, create/edit risks, score risks, assign mitigations/actions, publish risks (subject to governance), request/record evidence, and submit approval requests.
* **Approver:** Single-person approval authority for governed transitions (publishing for top-band risks; closure for higher-band risks).
* **Admin:** System governance (configuration, permissions, confidentiality groups, audit oversight). Admin may also hold Approver authority.

### 1.3 Confidential risks

* Default: published risks are visible to all Viewers read-only.
* A risk may be marked **Confidential** with:

  * a recorded **reason**, and
  * an explicit **access scope** (roles/groups/users).
* Non-authorised users do **not** see confidential risks (default behaviour: **hidden** rather than redacted stubs).

### 1.4 Risk intake and lifecycle (end-to-end)

#### A) Risk Suggestion workflow (intake)

1. **Reporter submits** a Risk Suggestion (context + optional attachments).
2. **Expert triages**:

   * Convert to official risk (Draft), or
   * Request more information, or
   * Reject with rationale.

#### B) Official Risk workflow (register)

**Draft** → (if required) **Pending Publish Approval** → **Active** → **Monitoring** → (if required) **Pending Closure Approval** → **Closed** → **Archived**

### 1.5 Scoring model and governance triggers

* **5×5 matrix** using **Likelihood (1–5)** and **Impact (1–5)**.
* Numeric score **L×I (1–25)** may be recorded for reporting, but **rating label is matrix-cell based**.
* Rating labels used:

  * **Very low, Low, Medium, High, Very high, Extreme**
* Governance triggers are driven by the **rating label**.

### 1.6 Publishing approvals (one-person approval)

* **Low / Medium / High:** Expert may publish directly.
* **Very high / Extreme:** Requires **one Approver** to publish.

### 1.7 Closure approvals (one-person approval)

* **Low / Medium:** Expert may close directly (subject to closure rules).
* **High / Very high / Extreme:** Requires **one Approver** to approve closure.

### 1.8 Residual risk rule

* **Residual scoring is not required at submission/triage.**
* **Residual scoring is mandatory to close any risk.**

### 1.9 Evidence rule

* **Evidence is required for Medium and above** to:

  * close mitigation actions, and
  * close the risk.

### 1.10 Read-only register

* Viewers have **no comments and no write interactions**.
* Viewers can search/filter/view/export only.

---

## 2. Risk Analysis & Mitigation Document Builder (sub-module)

### 2.1 Problem addressed

Clients frequently require a **written Risk Analysis and Mitigation document**. Many risks repeat across projects and sites. Recreating risks in the register causes duplication and inconsistency.

### 2.2 Solution

Introduce a sub-module that creates a client-facing document by **selecting one or more closed risks** (and optionally curated playbooks), tailoring them for the job context, and exporting a controlled document.

### 2.3 Core concepts

* **Risk Pack:** A document “container” for a client/job submission.
* **Risk Pack Item:** A selected risk (typically a closed risk) instantiated into the pack.
* **Risk Playbook (optional enhancement):** A curated, approved mitigation pattern derived from repeated closed risks.

### 2.4 Workflow

1. Create a **Risk Pack** (client/job metadata; template selection; confidentiality level).
2. Select one or more **closed risks** from the internal library.
3. Tailor each item to the job (applicability notes, roles, assumptions, selected mitigations, residual for the job).
4. Generate the document (**DOCX + PDF**) with **versioning** and audit trail.

### 2.5 Guardrails

* Prevent leakage of internal-only information by default (names, internal notes, sensitive attachments).
* Confidential risks require explicit permission to include.
* Evidence may be included as **summaries/references** unless explicitly permitted.

---

## 3. Agreed user stories

### 3.1 Viewer (All users)

* **V1:** As a viewer, I can browse the Risk Register and open a risk record to understand current risk exposure.
* **V2:** As a viewer, I can filter/search by site/process, category, rating, status, owner, overdue actions, and review dates.
* **V3:** As a viewer, I can export a read-only register extract for reporting.
* **V4:** As a viewer, I cannot view confidential risks unless access is granted.

### 3.2 Reporter (Risk Suggestions)

* **R1:** As a reporter, I can submit a risk suggestion with context and attachments.
* **R2:** As a reporter, I can see the status of my suggestions (received / needs info / accepted / rejected).
* **R3:** As a reporter, I can add clarifications and attachments when more information is requested.

### 3.3 Expert (Risk editor)

* **E1:** As an expert, I can triage suggestions and convert them into official risks.
* **E2:** As an expert, I can create/edit risks, assign ownership, set scope/category, and score inherent risk via the matrix.
* **E3:** As an expert, I can publish Low/Medium/High risks once required fields are complete.
* **E4:** As an expert, I can submit Very high/Extreme risks for publish approval.
* **E5:** As an expert, I can create mitigation actions, assign action owners, set due dates, and track status.
* **E6:** As an expert, I can set review cadence and record review outcomes.
* **E7:** As an expert, I can close Low/Medium risks once residual scoring is recorded and actions are completed/waived.
* **E8:** As an expert, I can submit High+ risks for closure approval.
* **E9:** As an expert, I can mark a risk confidential (if permitted), provide a reason, and define access scope.

### 3.4 Approver (one-person approvals)

* **A1:** As an approver, I can approve/reject publishing for Very high/Extreme risks.
* **A2:** As an approver, I can approve/reject closure for High/Very high/Extreme risks.
* **A3:** As an approver, I can see queues for pending publish and pending closure decisions.

### 3.5 Admin (governance)

* **AD1:** As an admin, I can configure the matrix mapping, categories, and reference lists.
* **AD2:** As an admin, I can manage confidentiality groups and access rules.
* **AD3:** As an admin, I can review audit logs for scoring/status/approvals changes.

### 3.6 Risk Pack Builder

* **P1:** As an expert, I can create a Risk Pack for a client/job and select closed risks to reuse.
* **P2:** As an expert, I can tailor selected risks to the job context without duplicating them in the register.
* **P3:** As an expert, I can generate a Risk Analysis & Mitigation document (DOCX/PDF) with version control.
* **P4:** As an admin, I can manage document templates and control what internal fields may appear in exports.

---

## 4. QHSE Risk Technical Specification (non-software; UK terminology)

### 4.1 Purpose

Define the organisational method to identify, assess, treat, monitor, and close risks with consistent scoring, evidence-based mitigation, confidentiality controls, and auditable governance suitable for client submission and internal assurance.

### 4.2 Scope

Applies across DML operations, projects, and functions for QHSE and operational risks.

### 4.3 Definitions

* **Risk:** An uncertain event/condition that, if realised, affects Quality, Health, Safety, Environment, compliance, delivery, cost, or reputation.
* **Inherent Risk:** Risk level before additional targeted mitigations.
* **Residual Risk:** Risk level after controls and mitigations.
* **Control:** Measure reducing likelihood and/or impact (preventive, detective, corrective).
* **Mitigation Action:** Task to reduce exposure, strengthen controls, or reduce consequences.
* **Evidence:** Objective proof of implementation/effectiveness (records, checklists, test results, inspections, training logs, photos, certificates, etc.).
* **Confidential Risk:** Risk record with restricted visibility due to security/client sensitivity/legal reasons.

### 4.4 Risk identification and intake

* Any user may submit a **Risk Suggestion**.
* Experts triage suggestions and convert to risks, request more info, or reject with rationale.

### 4.5 Risk assessment method

#### 4.5.1 Likelihood (Hybrid)

* Likelihood is scored **1–5** using descriptive definitions.
* The organisation may provide **frequency hints** (guidance) to improve consistency.

Likelihood scale:

1. **Rare**
2. **Unlikely**
3. **Moderate**
4. **Likely**
5. **Almost Certain**

#### 4.5.2 Impact (Split Q/H/S/E)

Impact is assessed across four dimensions:

* **Quality (Q)**
* **Health (H)**
* **Safety (S)**
* **Environment (E)**

Each dimension is scored **1–5**. The overall impact used for the matrix is:
**Impact(overall) = max(Q, H, S, E)**

Impact scale (overall):

1. **Insignificant**
2. **Minor**
3. **Significant**
4. **Major**
5. **Severe**

#### 4.5.3 Matrix rating (cell-based)

* Inherent and residual ratings are determined by the configured **5×5 matrix**.
* Labels: **Very low, Low, Medium, High, Very high, Extreme**.
* Numeric product **L×I** may be recorded for reporting, but governance is driven by the **cell label**.

### 4.6 Treatment requirements by rating

#### 4.6.1 Mitigation planning

* **Medium and above:** mitigation actions are required unless formally waived with documented justification and acceptance.
* **High/Very high/Extreme:** mitigation actions are mandatory by default.

#### 4.6.2 Evidence requirements

* **Medium and above:** evidence is required to close mitigation actions and to close the risk.

### 4.7 Residual risk

* Residual scoring is optional during initial submission/triage.
* **Residual scoring is mandatory to close any risk.**

### 4.8 Review cadence

Each published risk must have a review cadence and next review date.

**Default review cadences (configurable):**

* **Very low:** 12 months
* **Low:** 6 months
* **Medium:** 3 months
* **High:** 1 month
* **Very high:** 2 weeks
* **Extreme:** 1 week

### 4.9 Roles, responsibilities, and authorities

#### 4.9.1 Publishing authority

* **Low/Medium/High:** Expert may publish.
* **Very high/Extreme:** requires one Approver to publish.

#### 4.9.2 Closure authority

* **Low/Medium:** Expert may close (subject to closure conditions).
* **High/Very high/Extreme:** requires one Approver to approve closure.

#### 4.9.3 Confidentiality authority

* Confidential classification requires a reason and defined access scope.
* Non-authorised personnel must not access confidential risks.

### 4.10 Closure conditions

A risk may be closed only when:

* Residual scoring is recorded (mandatory).
* Mitigation actions are completed or formally waived with documented rationale.
* **Medium and above:** evidence is recorded to support implementation/effectiveness.
* Closure notes explain the basis for closure and any remaining exposure.

**High/Very high/Extreme:** closure additionally requires Approver approval.

### 4.11 Client-facing Risk Analysis & Mitigation documentation (Risk Packs)

* A Risk Pack enables client-required written submissions without duplicating risks.
* Packs may source items from closed risks (and optionally playbooks).
* Exports must apply redaction controls by default.
* Documents are versioned and auditable (draft → submitted → revised).

---

## 5. Next step

The next deliverable is the **PRD** for the Risk module and Risk Pack Builder, aligned precisely to:

* workflows and gates,
* role authorities,
* confidentiality rules,
* matrix scoring,
* evidence and review cadence,
* document generation and template governance.

**Note:** A separate **Client demo script** will be produced *after* the PRD and is intentionally excluded from PRD scope.

## 6. Change log

* **2026-02-24:** Document created in Canvas per request; UK terminology and spelling applied.
* **2026-02-24:** Clarified next deliverable is PRD; demo script explicitly excluded from PRD scope.
