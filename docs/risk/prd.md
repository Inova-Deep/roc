# Deep Manufacturing (DML)

## Product Requirements Document (PRD) — Risk Module (Standalone) + Risk Packs

**Version:** 1.0
**Date:** 24 Feb 2026
**Company context:** UK-based manufacturing organisation (UK terminology and spelling).
**Module scope:** Standalone **Risk** module (no Opportunity management in this release).

---

## 1. Product summary

The DML Risk module provides a controlled, auditable way to record and manage risks across operations and projects, ensuring consistent assessment, evidence-based mitigation, confidentiality controls, and governance approvals. The module supports organisation-wide, read-only access to the Risk Register (subject to confidentiality), and includes a Risk Pack feature to generate client-required **Risk Analysis & Mitigation** documents by reusing established closed risks to avoid duplication.

---

## 2. Goals and success criteria

### 2.1 Goals

* Provide a single source of truth for risks (register) with clear ownership and accountability.
* Standardise risk assessment using a 5×5 matrix with UK-appropriate terminology.
* Drive mitigation execution via action tracking, evidence requirements, and review cadence.
* Support confidentiality for sensitive risks.
* Reduce duplicate risk entries by enabling reuse of closed risks in client documentation (Risk Packs).

### 2.2 Success criteria (measurable)

* ≥90% of Medium+ risks have at least one mitigation action and required evidence captured.
* ≥90% review compliance (reviews completed on or before due date) after adoption period.
* Reduced duplicate register entries for common risks (tracked via reuse through Risk Packs).
* Demonstrable audit trail for scoring changes, approvals, and closure decisions.

---

## 3. In scope

### 3.1 Core

* Risk Suggestions intake (any user) with expert triage.
* Official Risk Register with lifecycle, scoring, mitigation actions, evidence, reviews, closure.
* Confidential risk handling (hidden from non-authorised users).
* Publishing and closure approvals per governance rules.
* Reporting and dashboards for exposure, overdue items, and governance queues.

### 3.2 Risk Packs (client documentation)

* Create Risk Packs, select closed risks, tailor for job/client context, export DOCX/PDF, versioning.
* Template governance and export redaction defaults.

---

## 4. Out of scope (explicit)

* Opportunity management.
* Comments/discussion on risks by viewers (register is read-only).
* Full enterprise document management features (beyond Risk Pack templating/versioning).
* Advanced quantitative risk modelling (Monte Carlo, fault tree, bow-tie modelling) unless later agreed.
* “Client demo script” (separate deliverable after PRD).

---

## 5. Personas and roles

### 5.1 Personas

* **Shopfloor/Operations staff (Viewer/Reporter):** needs visibility of current risks and ability to raise risks.
* **QHSE/Risk professional (Expert):** manages assessment, mitigation, reviews, and closure preparation.
* **Leadership / Risk governance (Approver):** approves publication/closure for higher-risk items.
* **System owner (Admin):** configures policy, reference lists, confidentiality, templates, access.

### 5.2 RBAC roles

* **Viewer (All users):** read-only access to published, non-confidential risks.
* **Reporter:** can submit Risk Suggestions (unpublished intake).
* **Expert:** triage suggestions; create/edit risks; score; manage actions and evidence; publish within limits; submit approval requests.
* **Approver:** single-person approval authority for governed publish/closure.
* **Admin:** configure system; manage permissions and confidentiality groups; maintain templates; view audit.

---

## 6. Governance rules (locked)

### 6.1 Publishing approvals

* **Low / Medium / High:** Expert may publish directly.
* **Very high / Extreme:** requires **one Approver** to publish.

### 6.2 Closure approvals

* **Low / Medium:** Expert may close directly (subject to closure conditions).
* **High / Very high / Extreme:** requires **one Approver** to approve closure.

### 6.3 Residual risk

* Residual scoring not required at submission/triage.
* **Residual scoring mandatory to close any risk**.

### 6.4 Evidence

* **Medium and above:** evidence required to close mitigation actions and to close the risk.

### 6.5 Confidential risks

* Confidential risks are **hidden** from non-authorised users.
* Confidential classification requires a **reason** and defined **access scope**.

---

## 7. Risk assessment model

### 7.1 Likelihood terminology (1–5)

1 Rare
2 Unlikely
3 Moderate
4 Likely
5 Almost Certain

Likelihood is **hybrid**: descriptive wording with optional frequency hints to guide consistency.

### 7.2 Impact terminology (split Q/H/S/E)

Impact is scored per dimension:

* **Quality (Q)**
* **Health (H)**
* **Safety (S)**
* **Environment (E)**

Each dimension uses:
1 Insignificant
2 Minor
3 Significant
4 Major
5 Severe

Overall Impact used in matrix: **max(Q, H, S, E)**.

### 7.3 Risk rating labels (matrix cell-based)

Labels: **Very low, Low, Medium, High, Very high, Extreme**.

The rating label is determined by the **configured 5×5 matrix cell lookup** (not solely the numeric product), with L×I recorded for analytics.

---

## 8. Review cadence (defaults)

Each published risk must have a review cadence and next review date.

Default cadence by rating label (configurable):

* Very low: 12 months
* Low: 6 months
* Medium: 3 months
* High: 1 month
* Very high: 2 weeks
* Extreme: 1 week

---

## 9. End-to-end workflows

### 9.1 Risk Suggestions (intake)

**Submit** → **Received** → (Expert) **Needs more information** OR **Converted to Draft Risk** OR **Rejected**.

Key rules:

* Suggestions are not visible in the official register.
* Reporter can view the status of their own submissions.

### 9.2 Official Risk lifecycle

States:

* **Draft**
* **Pending Publish Approval** (only for Very high/Extreme)
* **Active**
* **Monitoring**
* **Pending Closure Approval** (for High+ closure)
* **Closed**
* **Archived**

### 9.3 Publish gate (Draft → Active)

Required fields minimum (configurable but recommended):

* Title + description
* Scope (site / area / process / project)
* Category
* Risk owner
* Inherent Likelihood + Impact (Q/H/S/E + overall)
* Rating label (derived)
* Review cadence + next review date
* At least one of: existing controls summary OR planned mitigation actions
* Confidential flag + access scope if applicable

Routing:

* If label ∈ {Very high, Extreme} → Pending Publish Approval.
* Else → publish directly.

### 9.4 Mitigation actions and evidence

* Risks may have multiple mitigation actions.
* Action states: Draft → In progress → Completed → Verified (optional) / Accepted.
* Evidence required to complete/close actions for Medium+.

### 9.5 Review workflow

* System prompts owners/experts for reviews due soon/overdue.
* Review record captures:

  * whether risk context changed
  * whether scoring needs update
  * control effectiveness notes
  * new actions required
  * updated next review date

### 9.6 Closure gate

Closure prerequisites (all risks):

* Residual scoring recorded (Likelihood + Q/H/S/E impacts; overall impact; residual label)
* Actions completed or waived with documented rationale
* Closure notes recorded
* Medium+ evidence present for actions and closure basis

Routing:

* If label ∈ {High, Very high, Extreme} → Pending Closure Approval.
* Else → close directly.

---

## 10. Functional requirements

### 10.1 Risk Register (viewer experience)

* List view with filters:

  * site/area/process/project
  * category
  * rating label
  * status
  * owner
  * confidentiality (hidden for non-authorised)
  * overdue actions
  * reviews due/overdue
  * date raised / last reviewed
* Sorting defaults:

  * highest rating first (Extreme → Very low)
  * then overdue actions
  * then next review date
* Export:

  * CSV and PDF summary extract (configurable fields)

### 10.2 Risk detail (read-only for viewers)

* Overview: description, scope, category, status, owner
* Assessment:

  * Inherent: Likelihood, Q/H/S/E impacts, overall impact, label, score
  * Residual (when present): same fields
* Controls summary
* Mitigation actions list (status, owners, due dates, evidence indicators)
* Review history
* Attachments/evidence (subject to confidentiality)
* Audit trail (read-only, role-gated)

### 10.3 Expert edit capabilities

* Create/edit risk fields.
* Set confidentiality + access scope (if permitted).
* Manage actions (create/assign/due dates/status).
* Attach evidence.
* Submit publish/closure for approval where required.

### 10.4 Approval queues (Approver)

* Pending publish approvals (Very high/Extreme)
* Pending closure approvals (High+)
* Approver actions:

  * approve
  * reject with required changes
  * optional “request clarification” (keeps in queue)

### 10.5 Admin configuration

* Reference lists: categories, sites, processes, functions, statuses, evidence types.
* Matrix configuration:

  * Likelihood labels
  * Impact labels
  * Cell-to-rating label mapping
* Review cadence defaults by label
* Confidentiality groups and access policies
* Template management for Risk Packs

---

## 11. Risk Packs (client documentation)

### 11.1 Risk Pack creation

Fields:

* Client name
* Project/job identifier
* Site/location
* Document type (RAM / Risk Assessment / Client template variant)
* Template selection
* Confidentiality level
* Owner

### 11.2 Selecting risks

* Search closed risks (and optionally monitoring risks if allowed by policy).
* Add selected risks as Pack Items.

### 11.3 Tailoring Pack Items

For each included risk:

* Applicability notes / assumptions
* Selected controls/mitigations (toggle inclusion)
* Job-specific responsible roles (not necessarily historical people)
* Job-specific residual scoring (optional per policy, but supported)
* Optional additional mitigations

### 11.4 Export and versioning

* Export formats: **DOCX + PDF**.
* Versioning: draft → submitted → revised.
* Audit trail for who generated and who edited.

### 11.5 Redaction defaults

By default, exports must not include:

* personal names unless explicitly included
* internal-only notes
* confidential attachments
* internal record identifiers (optional; configurable)

---

## 12. Data model (logical)

### 12.1 Core entities

* **RiskSuggestion**
* **Risk**
* **RiskAssessment** (inherent + residual, plus change history)
* **MitigationAction**
* **EvidenceItem**
* **RiskReview**
* **ApprovalDecision** (publish/closure)
* **ConfidentialAccessRule** (risk ↔ group/user)

### 12.2 Risk Pack entities

* **RiskPack**
* **RiskPackItem**
* **RiskPackVersion**
* **DocumentTemplate**

### 12.3 Key relationships

* RiskSuggestion → (optional) converted to Risk
* Risk → many MitigationActions
* Risk → many EvidenceItems
* Risk → many RiskReviews
* Risk → many ApprovalDecisions
* RiskPack → many RiskPackItems
* RiskPackItem references a Risk (source) and stores job-specific tailoring fields

---

## 13. Reporting and dashboards

Minimum reporting set:

* Risk heatmap (Likelihood vs Impact)
* Distribution by rating label
* Risks by category/site/process
* Overdue mitigation actions (by owner, by site)
* Reviews due/overdue (compliance)
* Approval backlog (pending publish/closure)
* Trend: number of High+ risks over time; closure cycle time

Exports:

* Register extract
* Action list extract
* Review compliance extract

---

## 14. Notifications and reminders

Events:

* Suggestion received (to experts)
* Suggestion needs more information (to reporter)
* Action due soon / overdue (to action owner + risk owner)
* Review due soon / overdue (to risk owner/experts)
* Publish approval required (to approvers)
* Closure approval required (to approvers)

Channels (configurable): in-app + email (future option).

---

## 15. Audit, compliance, and assurance

* Audit trail for:

  * scoring changes (who/when/what)
  * status transitions
  * approvals (publish/closure)
  * confidentiality changes and access grants
  * document exports and versions
* Evidence items must retain:

  * uploader, date/time, type, association (risk/action/closure)

---

## 16. Security and confidentiality

* Enforce least privilege (role-based access).
* Confidential risks must be hidden from non-authorised users (not discoverable via search/export).
* Approval actions require elevated role.
* Exports must honour confidentiality and redaction policies.

---

## 17. Non-functional requirements (NFRs)

### 17.1 Performance

* Register list loads within acceptable time under typical organisation size.
* Filtering and searching responsive for day-to-day operational use.

### 17.2 Availability and resilience

* Suitable uptime for business-critical QHSE operations.
* Backups and restore processes defined.

### 17.3 Data retention

* Retain risks and evidence for a configurable period (default aligned to organisational policy).

### 17.4 Accessibility and usability

* Clear visual indicators for rating labels, approvals, overdue items, and confidentiality.

---

## 18. Acceptance criteria (high-level)

* A Viewer can browse/export the register but cannot create/edit/comment.
* A Reporter can submit a suggestion and track its status.
* An Expert can convert suggestions, create risks, score them using the matrix, assign actions, and publish Low/Medium/High.
* Very high/Extreme cannot be published without a single Approver decision.
* No risk can be closed without residual scoring.
* Medium+ actions and closures cannot be completed without evidence.
* High+ closures cannot be completed without a single Approver decision.
* Confidential risks are invisible to non-authorised users across UI and exports.
* Risk Packs can be created from closed risks and exported to DOCX/PDF with versioning and default redaction.

---

## 19. Open items (to be finalised during detailed design)

* Exact matrix cell-to-label mapping values (to be configured to match the agreed matrix artefact).
* Final list of risk categories and scope taxonomy (site/area/process/project).
* Evidence type taxonomy and mandatory evidence rules per action type (if desired).
* Whether Risk Packs may include non-closed risks under exception (default: closed only).

---

## 20. Change log

* **2026-02-24:** PRD v1.0 drafted (Risk module + Risk Packs), UK terminology applied; demo script excluded.
