import {
  buildAssessment,
  type User, type Risk, type RiskSuggestion, type RiskPack,
  type MitigationAction, type EvidenceItem, type RiskReview,
  type ApprovalDecision, type Opportunity,
  type ContingencyPlan,
} from '../types'

// ─── Users ────────────────────────────────────────────────────────────────────

export const MOCK_USERS: User[] = [
  { id: 'u-001', name: 'Sarah Chen',       initials: 'SC', role: 'expert',   department: 'QHSE',              email: 's.chen@dml.co.uk'       },
  { id: 'u-002', name: 'Mike Johnson',     initials: 'MJ', role: 'expert',   department: 'Health & Safety',   email: 'm.johnson@dml.co.uk'    },
  { id: 'u-003', name: 'Dr James Williams',initials: 'JW', role: 'approver', department: 'Operations',        email: 'j.williams@dml.co.uk'   },
  { id: 'u-004', name: 'Emma Thompson',    initials: 'ET', role: 'admin',    department: 'IT & Compliance',   email: 'e.thompson@dml.co.uk'   },
  { id: 'u-005', name: 'Tom Clarke',       initials: 'TC', role: 'reporter', department: 'Production',        email: 't.clarke@dml.co.uk'     },
  { id: 'u-006', name: 'Lisa Patel',       initials: 'LP', role: 'viewer',   department: 'Quality',           email: 'l.patel@dml.co.uk'      },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function ev(id: string, name: string, uploadedById: string, date: string, association: 'action' | 'closure' = 'action'): EvidenceItem {
  return { id, name, type: 'document', uploadedById, uploadedDate: date, association }
}

function act(
  id: string, title: string, description: string, assigneeId: string, dueDate: string,
  status: MitigationAction['status'], evidence: EvidenceItem[] = [], completedDate?: string,
): MitigationAction {
  return { id, title, description, assigneeId, dueDate, status, evidence, completedDate }
}

function rev(id: string, reviewedById: string, date: string, nextDate: string, notes: string): RiskReview {
  return { id, reviewedById, reviewedDate: date, contextChanged: false, scoringUpdateNeeded: false, controlEffectivenessNotes: notes, newActionsRequired: false, nextReviewDate: nextDate }
}

function apd(
  id: string, type: 'publish' | 'closure', reqById: string, reqDate: string,
  decById?: string, decDate?: string, decision?: 'approved' | 'rejected', notes?: string,
): ApprovalDecision {
  return { id, type, requestedById: reqById, requestedDate: reqDate, decidedById: decById, decidedDate: decDate, decision, notes }
}

// ─── Risks ────────────────────────────────────────────────────────────────────

export const MOCK_RISKS: Risk[] = [
  // ── RSK-0001 · Machine Guarding · Active · High ───────────────────────────
  {
    id: 'r-001', referenceNo: 'RSK-0001',
    title: 'Machine Guarding Failure — Press 3',
    description: 'Inadequate interlocked guarding on Press 3 in the fabrication bay creates a risk of operator contact with moving parts during production and tool change operations. The existing fixed guard has a missing fastener allowing partial displacement.',
    category: 'health_safety', site: 'Main Site', area: 'Fabrication Bay', process: 'Press Operations',
    ownerId: 'u-001', status: 'active', isConfidential: false,
    inherent: buildAssessment(3, 1, 4, 5, 1), // max S=5 → matrix[3][5]='high'
    residual: buildAssessment(2, 1, 2, 2, 1),
    existingControls: 'Fixed guard in place (one fastener missing). Operator training on LOTO procedures completed. Daily pre-shift checks by supervisor.',
    actions: [
      act('a-001-1', 'Replace missing guard fasteners', 'Fit replacement M8 bolts to guarding panel on Press 3 and verify interlock function on completion.', 'u-002', '2026-01-15', 'completed', [ev('ev-001-1', 'Guard Repair Sign-off Sheet.pdf', 'u-002', '2026-01-14')], '2026-01-14'),
      act('a-001-2', 'Full guarding audit — fabrication bay', 'Third-party mechanical guarding audit of all presses against PSSR 2000 requirements.', 'u-001', '2026-03-31', 'in_progress'),
    ],
    reviews: [rev('rv-001-1', 'u-001', '2026-01-20', '2026-02-17', 'Guard repaired; residual risk reduced. Audit in progress — continue monitoring.')],
    approvalDecisions: [],
    reviewCadenceWeeks: 4, nextReviewDate: '2026-03-10',
    raisedById: 'u-005', raisedDate: '2025-12-10', lastModifiedDate: '2026-01-20',
  },

  // ── RSK-0002 · Coolant Spill · Active · Very High ─────────────────────────
  {
    id: 'r-002', referenceNo: 'RSK-0002',
    title: 'Coolant System Failure — Environmental Spill Risk',
    description: 'A failure of the centralised coolant distribution system could release up to 2,000 litres of water-miscible coolant into the drainage network, risking a controlled water discharge breach under Environmental Permitting Regulations (EPR) 2016.',
    category: 'environment', site: 'Main Site', area: 'Machining Hall', process: 'CNC Machining',
    ownerId: 'u-001', status: 'active', isConfidential: false,
    inherent: buildAssessment(4, 1, 1, 1, 5), // max E=5 → matrix[4][5]='very_high'
    residual: buildAssessment(2, 1, 1, 1, 3),
    existingControls: 'Bunded coolant tank area. Monthly inspection of pipework. Site drainage plan documented. Spill kits at 3 points in machining hall.',
    actions: [
      act('a-002-1', 'Install automatic flow shut-off valve on coolant mains', 'Fit solenoid-operated shut-off valve with leak sensor on main coolant feed to CNC suite.', 'u-001', '2026-04-30', 'in_progress'),
      act('a-002-2', 'Review and update drainage isolation procedure', 'Update COSHH Risk Assessment and site drainage isolation SOP to include coolant scenarios.', 'u-002', '2026-03-15', 'draft'),
    ],
    reviews: [],
    approvalDecisions: [apd('ap-002-1', 'publish', 'u-001', '2026-01-05', 'u-003', '2026-01-07', 'approved', 'Controls appropriate. Proceed with corrective actions.')],
    reviewCadenceWeeks: 2, nextReviewDate: '2026-03-01',
    raisedById: 'u-001', raisedDate: '2026-01-03', lastModifiedDate: '2026-01-07',
  },

  // ── RSK-0003 · Supplier Quality · Active · Medium ─────────────────────────
  {
    id: 'r-003', referenceNo: 'RSK-0003',
    title: 'Supplier Quality Escape — Incoming Material Non-Conformance',
    description: 'Risk of accepting non-conforming raw material from key suppliers due to gaps in incoming inspection coverage. Currently only 20% of incoming batches are inspected; Supplier A has recorded three escapes in the past 12 months.',
    category: 'quality', site: 'Main Site', area: 'Goods Inward',
    ownerId: 'u-002', status: 'active', isConfidential: false,
    inherent: buildAssessment(2, 4, 1, 1, 1), // max Q=4 → matrix[2][4]='medium'
    residual: buildAssessment(1, 3, 1, 1, 1),
    existingControls: 'Incoming inspection procedure (IQC-001). Supplier approved list maintained. Certificate of Conformance required for all deliveries.',
    actions: [
      act('a-003-1', 'Increase incoming inspection rate to 50% for Tier 1 suppliers', 'Revise IQC-001 sampling plan and brief goods inward team.', 'u-002', '2026-02-28', 'in_progress'),
      act('a-003-2', 'Issue formal 8D corrective action request to Supplier A', 'Issue 8D referencing three non-conformances. Set 30-day response deadline.', 'u-002', '2026-02-15', 'completed', [ev('ev-003-1', 'Supplier A 8D Request Letter.pdf', 'u-002', '2026-02-10')], '2026-02-10'),
    ],
    reviews: [],
    approvalDecisions: [],
    reviewCadenceWeeks: 13, nextReviewDate: '2026-05-01',
    raisedById: 'u-002', raisedDate: '2026-01-15', lastModifiedDate: '2026-02-10',
  },

  // ── RSK-0004 · Noise Exposure · Active · High ─────────────────────────────
  {
    id: 'r-004', referenceNo: 'RSK-0004',
    title: 'Noise-Induced Hearing Loss — CNC Workshop',
    description: 'Personal noise dosimetry measurements indicate average daily exposures of 83–87 dB(A) in the CNC workshop, approaching the upper exposure action value (85 dB(A)) under CNAWR 2005. Prolonged exposure without consistent hearing protection risks occupational deafness.',
    category: 'health_safety', site: 'Main Site', area: 'CNC Workshop',
    ownerId: 'u-002', status: 'active', isConfidential: false,
    inherent: buildAssessment(4, 1, 4, 1, 1), // max H=4 → matrix[4][4]='high'
    residual: buildAssessment(2, 1, 2, 1, 1),
    existingControls: 'Mandatory hearing protection zone signage. Ear defenders available at entry points. Annual audiometry for all CNC operatives.',
    actions: [
      act('a-004-1', 'Commission noise survey and full CNAWR risk assessment', 'Appoint UKAS-accredited occupational hygienist to undertake full workshop noise survey.', 'u-001', '2026-03-31', 'in_progress'),
      act('a-004-2', 'Install acoustic enclosures on three highest-noise CNC machines', 'Procure and fit acoustic enclosures. Validate noise reduction with post-installation dosimetry.', 'u-002', '2026-06-30', 'draft'),
    ],
    reviews: [],
    approvalDecisions: [],
    reviewCadenceWeeks: 4, nextReviewDate: '2026-03-17',
    raisedById: 'u-002', raisedDate: '2026-01-20', lastModifiedDate: '2026-01-20',
  },

  // ── RSK-0005 · Paint Booth Fire · Monitoring · Extreme ────────────────────
  {
    id: 'r-005', referenceNo: 'RSK-0005',
    title: 'Fire and Explosion — Paint Booth Solvent Storage',
    description: 'Solvent-based paint and thinners stored adjacent to the spray booth without adequate separation or DSEAR-compliant zoning. A flash fire or explosion in the paint booth could cause serious injury, fatality, and significant plant damage.',
    category: 'health_safety', site: 'Main Site', area: 'Paint Shop', process: 'Surface Finishing',
    ownerId: 'u-001', status: 'monitoring', isConfidential: false,
    inherent: buildAssessment(5, 1, 5, 5, 2), // max S=5 → matrix[5][5]='extreme'
    residual: buildAssessment(2, 1, 2, 2, 1),
    existingControls: 'Automatic CO₂ suppression in spray booth. ATEX-rated equipment in booth. Annual DSEAR assessment. Hot work permit system.',
    actions: [
      act('a-005-1', 'Relocate solvent storage to DSEAR-compliant external store', 'Design and install purpose-built solvent store with ventilation, bunding, and fire separation per DSEAR and HSG140.', 'u-001', '2026-04-30', 'completed', [ev('ev-005-1', 'Solvent Store Installation Certificate.pdf', 'u-001', '2026-04-25'), ev('ev-005-2', 'Post-install DSEAR Inspection Record.pdf', 'u-001', '2026-04-28')], '2026-04-28'),
      act('a-005-2', 'Update DSEAR explosion protection document', 'Revise EPD to reflect new solvent store and updated zone drawings.', 'u-001', '2026-05-31', 'completed', [ev('ev-005-3', 'Updated EPD v2.pdf', 'u-001', '2026-05-20')], '2026-05-20'),
    ],
    reviews: [
      rev('rv-005-1', 'u-001', '2025-10-01', '2026-01-01', 'DSEAR actions progressing. Storage relocation project on track.'),
      rev('rv-005-2', 'u-001', '2026-01-05', '2026-02-10', 'Solvent store installation complete. Risk downgraded to Monitoring pending final DSEAR sign-off.'),
    ],
    approvalDecisions: [apd('ap-005-1', 'publish', 'u-001', '2025-09-15', 'u-003', '2025-09-17', 'approved', 'Approved. Solvent relocation must be prioritised.')],
    reviewCadenceWeeks: 2, nextReviewDate: '2026-02-24',
    raisedById: 'u-001', raisedDate: '2025-09-12', lastModifiedDate: '2026-01-05',
  },

  // ── RSK-0006 · Manual Handling · Active · Medium ──────────────────────────
  {
    id: 'r-006', referenceNo: 'RSK-0006',
    title: 'Manual Handling Injury — Heavy Castings',
    description: 'Operators in the foundry preparation area manually handle rough castings weighing 15–35 kg during deburring and inspection. Risk of musculoskeletal injury to back, shoulder, and wrist.',
    category: 'health_safety', site: 'Main Site', area: 'Foundry Prep', process: 'Deburring & Inspection',
    ownerId: 'u-002', status: 'active', isConfidential: false,
    inherent: buildAssessment(3, 1, 3, 2, 1), // max H=3 → matrix[3][3]='medium'
    residual: buildAssessment(2, 1, 2, 1, 1),
    existingControls: 'Manual handling training in induction. Mechanical lifting aid (jib crane) available. Team handling protocol for items >25 kg.',
    actions: [
      act('a-006-1', 'Procure and install two additional vacuum-lift manipulators', 'Assess suitable vacuum lifter specifications with foundry team. Procure, install, and train operators.', 'u-002', '2026-05-31', 'draft'),
      act('a-006-2', 'Undertake MAC assessment — foundry prep', 'Manual handling assessment for all frequent tasks in foundry prep. Update risk assessment.', 'u-001', '2026-03-31', 'in_progress'),
    ],
    reviews: [],
    approvalDecisions: [],
    reviewCadenceWeeks: 13, nextReviewDate: '2026-05-01',
    raisedById: 'u-002', raisedDate: '2026-01-18', lastModifiedDate: '2026-01-18',
  },

  // ── RSK-0007 · Data Loss · Draft · Medium ────────────────────────────────
  {
    id: 'r-007', referenceNo: 'RSK-0007',
    title: 'Production Records Data Loss — IT System Failure',
    description: 'Loss of production records held only on local workstation drives could result in inability to demonstrate AS9100 traceability, and potential legal liability.',
    category: 'compliance', site: 'Main Site', area: 'Production Office',
    ownerId: 'u-004', status: 'draft', isConfidential: false,
    inherent: buildAssessment(2, 4, 1, 1, 1), // max Q=4 → matrix[2][4]='medium'
    existingControls: 'Shared drive backup scheduled weekly. Some records stored locally on production workstations.',
    actions: [
      act('a-007-1', 'Audit critical production records and migrate to central server', 'Identify all AS9100-required records on local drives. Migrate to shared server with daily backup.', 'u-004', '2026-04-30', 'draft'),
    ],
    reviews: [],
    approvalDecisions: [],
    reviewCadenceWeeks: 13, nextReviewDate: '2026-05-15',
    raisedById: 'u-004', raisedDate: '2026-02-01', lastModifiedDate: '2026-02-01',
  },

  // ── RSK-0008 · Contractor Competency · Active · High ─────────────────────
  {
    id: 'r-008', referenceNo: 'RSK-0008',
    title: 'Contractor Competency Gap — Maintenance Subcontractors',
    description: 'External maintenance contractors performing PPM may lack site-specific knowledge or sufficient QHSE competence, increasing risk of incorrect maintenance, equipment damage, or a safety incident.',
    category: 'health_safety', site: 'Main Site',
    ownerId: 'u-001', status: 'active', isConfidential: false,
    inherent: buildAssessment(3, 3, 4, 3, 1), // max H=4 → matrix[3][4]='high'
    residual: buildAssessment(2, 2, 2, 2, 1),
    existingControls: 'Contractor induction mandatory. Permit to work system for high-risk activities. Site H&S rules document issued to all contractors.',
    actions: [
      act('a-008-1', 'Implement contractor pre-qualification portal', 'Define minimum competency requirements by trade. Establish portal to verify qualifications, insurance, and H&S policies.', 'u-001', '2026-06-30', 'draft'),
      act('a-008-2', 'Introduce contractor performance review process', 'Quarterly review of contractor performance against safety and quality KPIs.', 'u-001', '2026-04-30', 'in_progress'),
    ],
    reviews: [],
    approvalDecisions: [],
    reviewCadenceWeeks: 4, nextReviewDate: '2026-03-10',
    raisedById: 'u-001', raisedDate: '2026-01-22', lastModifiedDate: '2026-01-22',
  },

  // ── RSK-0009 · Dust Extraction · Pending Publish · Very High ─────────────
  {
    id: 'r-009', referenceNo: 'RSK-0009',
    title: 'Dust Extraction System Failure — Respirable Silica Exposure',
    description: 'Failure of the local exhaust ventilation (LEV) system on grinding and cutting lines would expose operators to respirable crystalline silica (RCS) above the WEL (0.1 mg/m³ under COSHH 2002). Silicosis is irreversible and fatal.',
    category: 'health_safety', site: 'Main Site', area: 'Grinding & Cutting', process: 'Abrasive Operations',
    ownerId: 'u-002', status: 'pending_publish_approval', isConfidential: false,
    inherent: buildAssessment(4, 1, 5, 2, 1), // max H=5 → matrix[4][5]='very_high'
    existingControls: 'LEV system installed and operational. Annual LEV examination under COSHH. FFP3 RPE mandatory in zone.',
    actions: [
      act('a-009-1', 'Install LEV failure alarm and automatic line stop', 'Fit differential pressure sensor to LEV ductwork with alarm and automated emergency stop on cutting line PLC.', 'u-002', '2026-05-31', 'draft'),
      act('a-009-2', 'Commission RCS air monitoring survey', 'Appoint occupational hygienist for personal and static RCS monitoring in grinding and cutting area.', 'u-001', '2026-03-31', 'draft'),
    ],
    reviews: [],
    approvalDecisions: [apd('ap-009-1', 'publish', 'u-002', '2026-02-20')],
    reviewCadenceWeeks: 2, nextReviewDate: '2026-03-06',
    raisedById: 'u-002', raisedDate: '2026-02-18', lastModifiedDate: '2026-02-20',
  },

  // ── RSK-0010 · Non-Conforming Product · Monitoring · High ────────────────
  {
    id: 'r-010', referenceNo: 'RSK-0010',
    title: 'Release of Non-Conforming Product to Customer',
    description: 'Risk of non-conforming finished product escaping final inspection and being despatched to customers, resulting in field failure, warranty claims, and potential loss of customer certification (AS9100).',
    category: 'quality', site: 'Main Site', area: 'Final Inspection', process: 'Despatch',
    ownerId: 'u-002', status: 'monitoring', isConfidential: false,
    inherent: buildAssessment(3, 5, 1, 3, 1), // max Q=5 → matrix[3][5]='high'
    residual: buildAssessment(1, 3, 1, 1, 1),
    existingControls: 'Final dimensional inspection 100% for aerospace parts. FAI process. Non-conformance control procedure QP-007. Customer return log maintained.',
    actions: [
      act('a-010-1', 'Implement digital inspection sign-off with barcode traceability', 'Replace paper inspection records with digital system linking part serial number to inspection record and inspector ID.', 'u-002', '2026-07-31', 'in_progress'),
    ],
    reviews: [rev('rv-010-1', 'u-002', '2026-01-10', '2026-02-07', 'Digital system project on track. No customer escapes in past 3 months. Moving to Monitoring.')],
    approvalDecisions: [],
    reviewCadenceWeeks: 4, nextReviewDate: '2026-02-28',
    raisedById: 'u-002', raisedDate: '2025-11-05', lastModifiedDate: '2026-01-10',
  },

  // ── RSK-0011 · Welding Fume · Active · High ───────────────────────────────
  {
    id: 'r-011', referenceNo: 'RSK-0011',
    title: 'Welding Fume Exposure — MIG/TIG Welding Bay',
    description: 'Following HSE guidance (2019), all welding fume is classified as carcinogenic. Operators in the welding bay require adequate LEV and/or RPE to reduce fume exposure below WELs for manganese, hexavalent chromium, and other constituents.',
    category: 'health_safety', site: 'Main Site', area: 'Welding Bay',
    ownerId: 'u-001', status: 'active', isConfidential: false,
    inherent: buildAssessment(4, 1, 4, 3, 1), // max H=4 → matrix[4][4]='high'
    residual: buildAssessment(2, 1, 2, 1, 1),
    existingControls: 'Fixed LEV extraction at 4 welding stations. Portable fume extractor for site welding. Air-fed welding helmets available for stainless/high-alloy welding.',
    actions: [
      act('a-011-1', 'Upgrade LEV extraction — two additional welding stations', 'Install fixed on-gun LEV extraction units on stations 3 and 4.', 'u-001', '2026-03-31', 'in_progress'),
      act('a-011-2', 'Welding fume health surveillance programme', 'Annual occupational health assessment for all welders. Baseline spirometry for all current welders by Q2 2026.', 'u-002', '2026-06-30', 'draft'),
    ],
    reviews: [],
    approvalDecisions: [],
    reviewCadenceWeeks: 4, nextReviewDate: '2026-03-17',
    raisedById: 'u-001', raisedDate: '2026-01-08', lastModifiedDate: '2026-01-08',
  },

  // ── RSK-0012 · Water Discharge · Active · Very High ──────────────────────
  {
    id: 'r-012', referenceNo: 'RSK-0012',
    title: 'Unauthorised Water Discharge — Trade Effluent Non-Compliance',
    description: 'The site operates under a trade effluent consent. A pH monitoring failure or storm event could result in discharge of non-compliant effluent to sewer, risking EA enforcement, permit revocation, and potential prosecution under EPR 2016.',
    category: 'environment', site: 'Main Site', area: 'Effluent Treatment',
    ownerId: 'u-001', status: 'active', isConfidential: false,
    inherent: buildAssessment(4, 1, 1, 1, 5), // max E=5 → matrix[4][5]='very_high'
    residual: buildAssessment(2, 1, 1, 1, 3),
    existingControls: 'Continuous pH monitoring with automatic dosing. Trade effluent consent limits displayed at ETP. Quarterly self-monitoring and reporting to water company. Emergency containment bund.',
    actions: [
      act('a-012-1', 'Install redundant pH probe with independent alarm', 'Fit second pH probe on independent circuit with high-priority alarm to SCADA system and site out-of-hours contact.', 'u-001', '2026-04-30', 'in_progress'),
      act('a-012-2', 'Review and update Environmental Incident Response Plan', 'Update EIRP to include ETP failure scenarios. Brief all relevant staff.', 'u-001', '2026-03-15', 'in_progress'),
    ],
    reviews: [],
    approvalDecisions: [apd('ap-012-1', 'publish', 'u-001', '2026-01-10', 'u-003', '2026-01-12', 'approved', 'Approved. Redundant monitoring installation must be expedited.')],
    reviewCadenceWeeks: 2, nextReviewDate: '2026-03-01',
    raisedById: 'u-001', raisedDate: '2026-01-08', lastModifiedDate: '2026-01-12',
  },

  // ── RSK-0013 · Working at Height · Pending Closure · Extreme ─────────────
  {
    id: 'r-013', referenceNo: 'RSK-0013',
    title: 'Fall from Height — Roof Access for Maintenance',
    description: 'Uncontrolled roof access for maintenance activities (guttering, HVAC, skylights) creates a fall-from-height risk of up to 8 m. A fall at this height is likely to be fatal or cause life-changing injury under WAH Regulations 2005.',
    category: 'health_safety', site: 'Main Site', area: 'Roof',
    ownerId: 'u-002', status: 'pending_closure_approval', isConfidential: false,
    inherent: buildAssessment(5, 1, 5, 5, 1), // max S=5 → matrix[5][5]='extreme'
    residual: buildAssessment(1, 1, 1, 1, 1),
    existingControls: 'Height safety policy. Roof access permit required. MEWP or scaffold required for all work >2 m. Personal fall arrest harness for emergency access.',
    actions: [
      act('a-013-1', 'Install permanent BS EN 13374 edge protection — full roof perimeter', 'Procure and install Class C edge protection (1.1 m guardrail + intermediate rail + toe board) to full roof perimeter.', 'u-002', '2026-01-31', 'completed', [ev('ev-013-1', 'Edge Protection Installation Certificate.pdf', 'u-002', '2026-01-28'), ev('ev-013-2', 'Third-party structural sign-off.pdf', 'u-002', '2026-01-30')], '2026-01-30'),
      act('a-013-2', 'Update WAH permit and deliver training', 'Revise WAH permit for roof access. Deliver toolbox talk to all maintenance staff. Issue to regular contractors.', 'u-002', '2026-02-15', 'completed', [ev('ev-013-3', 'TBT Attendance Sheet — Roof WAH.pdf', 'u-002', '2026-02-12')], '2026-02-12'),
    ],
    reviews: [
      rev('rv-013-1', 'u-002', '2025-11-01', '2026-01-01', 'Edge protection project awarded to contractor. Start on site Q1 2026.'),
      rev('rv-013-2', 'u-002', '2026-01-31', '2026-02-28', 'Edge protection installed and certified. Training complete. Submitting for closure approval.'),
    ],
    approvalDecisions: [
      apd('ap-013-1', 'publish',  'u-002', '2025-10-25', 'u-003', '2025-10-27', 'approved', 'Approved. Permanent edge protection must be prioritised.'),
      apd('ap-013-2', 'closure',  'u-002', '2026-02-21'),
    ],
    reviewCadenceWeeks: 1, nextReviewDate: '2026-03-01',
    raisedById: 'u-002', raisedDate: '2025-10-22', lastModifiedDate: '2026-02-21',
    closureNotes: 'Permanent BS EN 13374 Class C edge protection installed and third-party certified. WAH permit revised and all maintenance staff briefed. Residual risk rated Very Low. All actions completed with evidence. Requesting closure approval.',
  },

  // ── RSK-0014 · ISO 9001 Audit · Closed · Medium ──────────────────────────
  {
    id: 'r-014', referenceNo: 'RSK-0014',
    title: 'ISO 9001:2015 Surveillance Audit — Non-Conformance Risk',
    description: 'Risk of receiving major non-conformances at the scheduled BSI surveillance audit (March 2025) due to outstanding corrective actions from the 2024 audit and incomplete management review documentation.',
    category: 'compliance', site: 'Main Site',
    ownerId: 'u-004', status: 'closed', isConfidential: false,
    inherent: buildAssessment(3, 3, 1, 1, 1), // max Q=3 → matrix[3][3]='medium'
    residual: buildAssessment(1, 1, 1, 1, 1),
    existingControls: 'ISO 9001 QMS in place. Internal audit programme. Quarterly management review meetings.',
    actions: [
      act('a-014-1', 'Close all outstanding CARs from 2024 audit', 'Complete and verify closure of 4 outstanding corrective action reports before March 2025 audit.', 'u-004', '2025-02-28', 'completed', [ev('ev-014-1', 'CAR Closure Verification Pack.pdf', 'u-004', '2025-02-25')], '2025-02-25'),
      act('a-014-2', 'Complete and approve 2025 Management Review', 'Hold management review meeting covering all ISO 9001 cl.9.3 inputs. Approve minutes.', 'u-004', '2025-02-15', 'completed', [ev('ev-014-2', 'Management Review Minutes Feb-2025.pdf', 'u-004', '2025-02-14')], '2025-02-14'),
    ],
    reviews: [],
    approvalDecisions: [],
    reviewCadenceWeeks: 26, nextReviewDate: '2025-09-01',
    raisedById: 'u-004', raisedDate: '2025-01-10', lastModifiedDate: '2025-03-20',
    closureNotes: 'BSI surveillance audit completed 18 March 2025 with zero non-conformances. All CARs closed and management review complete.',
  },

  // ── RSK-0015 · Programme Risk · Active · Medium ──────────────────────────
  {
    id: 'r-015', referenceNo: 'RSK-0015',
    title: 'Programme Risk — Delivery Delay (Project Orion)',
    description: 'Supply chain disruption and extended machine tool lead times for Project Orion create a risk of missing the contracted delivery milestone of 30 June 2026. Late delivery penalty clause: £5,000/week up to a maximum of 10% of contract value.',
    category: 'operational', site: 'Main Site', project: 'Project Orion',
    ownerId: 'u-001', status: 'active', isConfidential: false,
    inherent: buildAssessment(3, 3, 1, 1, 1), // max Q=3 → matrix[3][3]='medium'
    existingControls: 'Project schedule baseline maintained. Weekly programme review with Project Manager. Two supply chain alternatives identified for critical tooling.',
    actions: [
      act('a-015-1', 'Place orders for long-lead tooling with alternative supplier', 'Dual-source critical special tooling with Supplier B. Place order by 1 March 2026.', 'u-001', '2026-03-01', 'in_progress'),
    ],
    reviews: [],
    approvalDecisions: [],
    reviewCadenceWeeks: 13, nextReviewDate: '2026-05-01',
    raisedById: 'u-001', raisedDate: '2026-02-10', lastModifiedDate: '2026-02-10',
  },

  // ── RSK-0016 · Legionella · Active · Very High · CONFIDENTIAL ─────────────
  {
    id: 'r-016', referenceNo: 'RSK-0016',
    title: 'Legionella Risk — Cooling Tower Systems',
    description: 'Recent water testing has identified Legionella bacteria at elevated counts (10²–10³ cfu/litre) in the cooling tower serving the heat treatment area. This risk is classified confidential pending legal and regulatory advice following notification to the HSE.',
    category: 'health_safety', site: 'Main Site', area: 'Heat Treatment', process: 'Cooling Tower Operations',
    ownerId: 'u-001', status: 'active', isConfidential: true,
    confidentialReason: 'HSE regulatory notification in progress. Legal advice in place. Disclosure beyond authorised personnel may prejudice regulatory response. Review classification in 30 days.',
    inherent: buildAssessment(4, 1, 5, 1, 1), // max H=5 → matrix[4][5]='very_high'
    residual: buildAssessment(2, 1, 2, 1, 1),
    existingControls: 'Cooling tower L8 risk assessment in place. Monthly biocide dosing. Quarterly water testing. Schematic and operational log maintained.',
    actions: [
      act('a-016-1', 'Immediate hyperchlorination of affected cooling tower', 'Emergency hyperchlorination treatment by specialist contractor. Confirm clearance via 72h post-treatment sample.', 'u-001', '2026-02-17', 'completed', [ev('ev-016-1', 'Lab Report — Post-treatment Sample.pdf', 'u-001', '2026-02-22')], '2026-02-22'),
      act('a-016-2', 'Commission independent L8 investigation and remediation plan', 'Appoint Legionella specialist to identify root cause of elevated count and produce written remediation scheme.', 'u-001', '2026-03-07', 'in_progress'),
    ],
    reviews: [],
    approvalDecisions: [apd('ap-016-1', 'publish', 'u-001', '2026-02-17', 'u-003', '2026-02-17', 'approved', 'Approved as confidential. Limit disclosure to QHSE team and senior leadership only.')],
    reviewCadenceWeeks: 2, nextReviewDate: '2026-03-03',
    raisedById: 'u-001', raisedDate: '2026-02-17', lastModifiedDate: '2026-02-22',
  },
]

// ─── Risk Suggestions ─────────────────────────────────────────────────────────

export const MOCK_SUGGESTIONS: RiskSuggestion[] = [
  {
    id: 's-001', title: 'Trip hazard near Press 3 — loose cable tray cover',
    description: 'The cable tray cover on the south side of Press 3 is loose and creates a raised edge. Several operators have nearly tripped on it during shift changeovers. Needs fixing before someone gets hurt.',
    location: 'Fabrication Bay — Press 3 south side',
    submittedById: 'u-005', submittedDate: '2026-02-20', status: 'received',
  },
  {
    id: 's-002', title: 'Solvent storage labels missing in paint store',
    description: 'Several containers in the paint store have faded or missing COSHH/GHS labels. Not sure what some of them are. This seems like a compliance issue.',
    location: 'Paint Shop — solvent storage area',
    submittedById: 'u-006', submittedDate: '2026-02-15', status: 'needs_more_info',
    requestedInfoDetails: 'Please confirm: (1) approximate number of unlabelled containers; (2) whether any containers appear damaged or leaking; (3) date you observed this.',
    expertNotes: 'Requested additional information from Lisa. Will triage once details received.',
  },
  {
    id: 's-003', title: 'Forklift observed speeding in despatch area',
    description: 'I witnessed a forklift truck travelling well above the 5 mph site limit in the despatch bay on three occasions last week. The bay is shared with pedestrians during load-out.',
    location: 'Despatch Bay',
    submittedById: 'u-005', submittedDate: '2026-01-28', status: 'converted',
    expertNotes: 'Valid safety observation. Converted to formal risk RSK-0017 (transport/pedestrian segregation). Thank you for raising.',
    convertedToRiskId: 'r-013', // linked for demo
  },
  {
    id: 's-004', title: 'Eye wash station not working — CNC workshop',
    description: 'The plumbed eye wash station at the entrance to the CNC workshop is not functioning — no water flow when activated. It has been taped off.',
    location: 'CNC Workshop entrance',
    submittedById: 'u-005', submittedDate: '2026-02-05', status: 'rejected',
    rejectedRationale: 'Maintenance team confirmed this was repaired and back in service on 6 Feb 2026 — same day as submission. No residual risk. Closed as "resolved before triage".',
    expertNotes: 'Thank you for raising. The station was repaired within 24 hours — confirmed by maintenance log.',
  },
  {
    id: 's-005', title: 'No handrail on internal staircase — Block B',
    description: 'The secondary staircase in Block B (between ground and mezzanine levels) has no handrail on the left-hand side. It is used daily by stores staff carrying boxes.',
    location: 'Block B — secondary staircase',
    submittedById: 'u-006', submittedDate: '2026-02-22', status: 'received',
  },
]

// ─── Risk Packs ───────────────────────────────────────────────────────────────

export const MOCK_RISK_PACKS: RiskPack[] = [
  {
    id: 'p-001',
    name: 'Precision Components Ltd — Q1 2026 RAM',
    clientName: 'Precision Components Ltd',
    projectIdentifier: 'PCL-2026-Q1',
    site: 'Main Site',
    documentType: 'RAM',
    ownerId: 'u-001',
    status: 'submitted',
    version: 2,
    confidentialityLevel: 'client_confidential',
    items: [
      { id: 'pi-001-1', sourceRiskId: 'r-001', applicabilityNotes: 'Press operations applicable to PCL job lot PO-2261. Machine guarding controls fully implemented.', jobResponsibleRole: 'Production Supervisor', additionalMitigations: 'Client site induction for all DML staff attending PCL premises.' },
      { id: 'pi-001-2', sourceRiskId: 'r-006', applicabilityNotes: 'Heavy casting handling applicable to PCL raw material blanks (18–28 kg). Vacuum lift available on site.', jobResponsibleRole: 'Foundry Prep Operative' },
      { id: 'pi-001-3', sourceRiskId: 'r-014', applicabilityNotes: 'ISO 9001 quality management system applicable to all PCL supply. Surveillance audit passed March 2025.', jobResponsibleRole: 'Quality Manager' },
    ],
    createdDate: '2026-02-01',
    lastModifiedDate: '2026-02-10',
  },
  {
    id: 'p-002',
    name: 'Aerospace Client RAM — Project Alpha',
    clientName: 'AeroSys UK Ltd',
    projectIdentifier: 'ALPHA-2026',
    site: 'Main Site',
    documentType: 'RAM',
    ownerId: 'u-002',
    status: 'draft',
    version: 1,
    confidentialityLevel: 'client_confidential',
    items: [
      { id: 'pi-002-1', sourceRiskId: 'r-004', applicabilityNotes: 'CNC noise exposure applicable to all Project Alpha machining operations.', jobResponsibleRole: 'CNC Machinist' },
      { id: 'pi-002-2', sourceRiskId: 'r-011', applicabilityNotes: 'Welding fume applicable to titanium welding on Project Alpha brackets.', jobResponsibleRole: 'Welding Supervisor', additionalMitigations: 'Air-fed helmet mandatory for all titanium welding on Alpha components.' },
    ],
    createdDate: '2026-02-15',
    lastModifiedDate: '2026-02-20',
  },
]

// ─── Opportunities ─────────────────────────────────────────────────────────────

export const MOCK_OPPORTUNITIES: Opportunity[] = [
  // ── OPP-0001 · Automated Deburring · High · In Delivery ──────────────────────
  {
    id: 'opp-001',
    referenceNo: 'OPP-0001',
    dateIdentified: '2025-11-10',
    processFunction: 'Machining / Finishing',
    description: 'Introduce automated deburring station on CNC line 3 to eliminate manual deburring, reduce rework rates by an estimated 40%, and improve throughput by 12%.',
    feasibility: 4,
    benefit: 5,
    score: 20,
    category: 'high',
    implementationPlan: 'Q1 2026: vendor evaluation and trial unit on line 3. Q2: full installation. Q3: benefit measurement and evidence capture.',
    ownerId: 'u-001',
    targetDueDate: '2026-08-31',
    conformityCheckPass: true,
    requiresMOC: true,
    mocRef: 'MOC-2026-003',
    status: 'in_delivery',
    lastReviewDate: '2026-02-01',
    notes: 'Trial unit running since Jan 2026. Early data shows 38% rework reduction.',
    approvalDecisions: [],
    raisedById: 'u-001',
    raisedDate: '2025-11-10',
    lastModifiedDate: '2026-02-01',
  },

  // ── OPP-0002 · Supplier Consignment Stock · Medium · Active ──────────────────
  {
    id: 'opp-002',
    referenceNo: 'OPP-0002',
    dateIdentified: '2025-12-03',
    processFunction: 'Supply Chain / Procurement',
    description: 'Negotiate consignment stock agreement with 3 key raw material suppliers to reduce lead time variability and cut emergency procurement costs.',
    feasibility: 3,
    benefit: 4,
    score: 12,
    category: 'medium',
    implementationPlan: 'Pilot with primary aluminium supplier by end of Q1 2026. Track stock-out events and emergency orders.',
    ownerId: 'u-002',
    targetDueDate: '2026-06-30',
    requiresMOC: false,
    status: 'active',
    lastReviewDate: '2026-01-15',
    approvalDecisions: [],
    raisedById: 'u-001',
    raisedDate: '2025-12-03',
    lastModifiedDate: '2026-01-15',
  },

  // ── OPP-0003 · Digital COSHH Records · Medium · Closed ───────────────────────
  {
    id: 'opp-003',
    referenceNo: 'OPP-0003',
    dateIdentified: '2025-09-14',
    processFunction: 'QHSE / Compliance',
    description: 'Migrate COSHH assessments and substance register from paper-based to digital system (SharePoint) to improve accessibility and reduce audit preparation time.',
    feasibility: 5,
    benefit: 3,
    score: 15,
    category: 'high',
    implementationPlan: 'Digitise all existing assessments by end Oct 2025. Train all relevant staff. Verify at Nov audit.',
    ownerId: 'u-004',
    targetDueDate: '2025-11-30',
    conformityCheckPass: true,
    requiresMOC: false,
    benefitVerificationEvidence: 'Nov 2025 internal audit confirmed 100% digital compliance. Audit preparation time reduced from 4 hours to 45 minutes (evidence: Audit Report NOV-2025).',
    status: 'closed',
    dateClosedImplemented: '2025-12-01',
    lastReviewDate: '2025-12-01',
    approvalDecisions: [
      { id: 'oad-003-1', type: 'closure', requestedById: 'u-001', requestedDate: '2025-11-28', decidedById: 'u-003', decidedDate: '2025-12-01', decision: 'approved', notes: 'Evidence confirmed. Benefit clearly demonstrated.' },
    ],
    raisedById: 'u-001',
    raisedDate: '2025-09-14',
    lastModifiedDate: '2025-12-01',
  },

  // ── OPP-0004 · Shift Handover Standardisation · Low · Active ─────────────────
  {
    id: 'opp-004',
    referenceNo: 'OPP-0004',
    dateIdentified: '2026-01-07',
    processFunction: 'Production / Operations',
    description: 'Standardise shift handover log format across all production lines to reduce information loss between shifts and decrease early-shift defect rates.',
    feasibility: 5,
    benefit: 2,
    score: 10,
    category: 'medium',
    implementationPlan: 'Design standard form. Trial on line 1 for 4 weeks. Roll out if defect rate drops.',
    ownerId: 'u-002',
    targetDueDate: '2026-04-30',
    requiresMOC: false,
    status: 'active',
    approvalDecisions: [],
    raisedById: 'u-005',
    raisedDate: '2026-01-07',
    lastModifiedDate: '2026-01-07',
  },

  // ── OPP-0005 · Coolant Recycling System · High · Draft ───────────────────────
  {
    id: 'opp-005',
    referenceNo: 'OPP-0005',
    dateIdentified: '2026-02-10',
    processFunction: 'Machining / Environmental',
    description: 'Install closed-loop coolant recycling system on CNC lines 1 and 2 to reduce coolant disposal costs, environmental impact, and maintain optimal coolant concentration.',
    feasibility: 3,
    benefit: 4,
    score: 12,
    category: 'medium',
    ownerId: 'u-001',
    requiresMOC: true,
    status: 'draft',
    approvalDecisions: [],
    raisedById: 'u-001',
    raisedDate: '2026-02-10',
    lastModifiedDate: '2026-02-10',
  },

  // ── OPP-0006 · First Article Inspection Digitisation · High · Pending Closure ─
  {
    id: 'opp-006',
    referenceNo: 'OPP-0006',
    dateIdentified: '2025-10-20',
    processFunction: 'Quality / Inspection',
    description: 'Replace paper-based first article inspection (FAI) reports with digital forms linked to job cards to improve traceability, reduce transcription errors, and speed up sign-off.',
    feasibility: 4,
    benefit: 4,
    score: 16,
    category: 'high',
    implementationPlan: 'Q4 2025: digital FAI form design and pilot on high-complexity jobs. Q1 2026: full rollout and training. Q2: benefit measurement.',
    ownerId: 'u-001',
    targetDueDate: '2026-03-31',
    conformityCheckPass: true,
    requiresMOC: false,
    benefitVerificationEvidence: 'Feb 2026 quality review confirmed transcription errors eliminated and FAI sign-off time reduced from 2 days to 4 hours. Data: QA Report FEB-2026.',
    status: 'pending_closure_approval',
    lastReviewDate: '2026-02-15',
    approvalDecisions: [
      { id: 'oad-006-1', type: 'closure', requestedById: 'u-001', requestedDate: '2026-02-18', },
    ],
    raisedById: 'u-001',
    raisedDate: '2025-10-20',
    lastModifiedDate: '2026-02-18',
  },

  // ── OPP-0007 · Kanban for Consumables · Low · Active ─────────────────────────
  {
    id: 'opp-007',
    referenceNo: 'OPP-0007',
    dateIdentified: '2026-01-20',
    processFunction: 'Production / Stores',
    description: 'Implement simple Kanban system for cutting tool consumables to prevent stockouts and eliminate production stoppages caused by missing tooling.',
    feasibility: 5,
    benefit: 1,
    score: 5,
    category: 'low',
    requiresMOC: false,
    status: 'active',
    ownerId: 'u-002',
    notes: 'Low effort — can be trialled on line 3 stores shelf immediately.',
    approvalDecisions: [],
    raisedById: 'u-005',
    raisedDate: '2026-01-20',
    lastModifiedDate: '2026-01-20',
  },

  // ── OPP-0008 · Apprentice Upskilling Programme · High · In Delivery ───────────
  {
    id: 'opp-008',
    referenceNo: 'OPP-0008',
    dateIdentified: '2025-08-05',
    processFunction: 'HR / Capability',
    description: 'Structured 12-month upskilling programme for 4 apprentices covering CNC programming, CMM operation, and quality inspection to build internal capability and reduce reliance on contractors.',
    feasibility: 4,
    benefit: 5,
    score: 20,
    category: 'high',
    implementationPlan: 'Competency framework and training schedule agreed Sep 2025. Cohort started Oct 2025. Monthly progress reviews. Qualification target: Oct 2026.',
    ownerId: 'u-001',
    targetDueDate: '2026-10-31',
    requiresMOC: false,
    status: 'in_delivery',
    lastReviewDate: '2026-02-01',
    notes: 'All 4 apprentices on track. CNC programming module completed Jan 2026.',
    approvalDecisions: [],
    raisedById: 'u-001',
    raisedDate: '2025-08-05',
    lastModifiedDate: '2026-02-01',
  },

  // ── OPP-0009 · Preventive Maintenance Scheduling · Medium · Active ────────────
  {
    id: 'opp-009',
    referenceNo: 'OPP-0009',
    dateIdentified: '2025-11-25',
    processFunction: 'Maintenance / Reliability',
    description: 'Move from reactive to planned preventive maintenance for 8 key machines using OEM schedules and internal condition monitoring to reduce unplanned downtime.',
    feasibility: 3,
    benefit: 3,
    score: 9,
    category: 'medium',
    implementationPlan: 'OEM schedule review complete. PM cards created for 8 machines. Starting pilot on press line Feb 2026.',
    ownerId: 'u-002',
    targetDueDate: '2026-09-30',
    requiresMOC: false,
    status: 'active',
    lastReviewDate: '2026-01-10',
    approvalDecisions: [],
    raisedById: 'u-002',
    raisedDate: '2025-11-25',
    lastModifiedDate: '2026-01-10',
  },

  // ── OPP-0010 · Customer Feedback Loop · Low · Archived ───────────────────────
  {
    id: 'opp-010',
    referenceNo: 'OPP-0010',
    dateIdentified: '2025-06-01',
    processFunction: 'Customer Services / Quality',
    description: 'Establish a formal post-delivery feedback mechanism (quarterly questionnaire) to capture customer satisfaction data and identify improvement areas earlier.',
    feasibility: 4,
    benefit: 2,
    score: 8,
    category: 'medium',
    ownerId: 'u-001',
    requiresMOC: false,
    status: 'archived',
    notes: 'Superseded by Customer Experience Programme launched by Sales team Nov 2025 — separate initiative covers same scope.',
    approvalDecisions: [],
    raisedById: 'u-001',
    raisedDate: '2025-06-01',
    lastModifiedDate: '2025-11-20',
  },
]

// ─── Contingency Plans ────────────────────────────────────────────────────────

export const MOCK_CONTINGENCY_PLANS: ContingencyPlan[] = [
  // ── CP-0001 · Key Supplier Failure · Active · Test overdue ────────────────────
  {
    id: 'cp-001',
    referenceNo: 'CP-0001',
    criticalActivity: 'Raw Material Supply — Primary Aluminium',
    scenario: 'Primary aluminium supplier unable to deliver for 10+ working days (insolvency, logistics failure, or force majeure).',
    ownerId: 'u-001',
    status: 'active',
    actionsToReduceEffect: '1. Activate secondary supplier (Supplier B — pre-approved, safety stock 2 weeks). 2. Notify production planning to re-schedule lower-material jobs. 3. Issue customer communication for affected orders. 4. Place emergency order with tertiary supplier if needed.',
    responsibilities: 'Production Manager: activate secondary supplier. Procurement: emergency orders. QHSE Manager: customer communication. MD: decisions on sub-contracting.',
    communications: 'Internal: daily production briefing until resolved. External: contact affected customers within 24 hours of confirmed disruption; supplier account manager for root-cause update.',
    temporaryQualityControls: 'Incoming inspection on all emergency supply material regardless of approved supplier status. First Article Inspection on any new batch from secondary/tertiary source. Retain batch certificates.',
    recoveryRestartCriteria: 'Primary supplier confirmed operational and first delivery of standard material quality received and inspected. Production backlog assessed and customer delivery plan agreed.',
    planLocationLink: 'SharePoint: QHSE/Contingency Plans/CP-0001-Supplier-Failure.docx',
    testFrequency: 'annually',
    lastTestDate: '2024-11-15',
    testMethod: 'tabletop_exercise',
    testResultEvidence: 'Nov 2024 tabletop: secondary supplier contact confirmed active. Minor gap: emergency PO template not available in procurement folder — remedied Dec 2024.',
    nextTestDue: '2025-11-15',
    testHistory: [
      { id: 'cth-001-1', testDate: '2024-11-15', method: 'tabletop_exercise', result: 'passed_with_findings', evidenceNotes: 'Secondary supplier contact confirmed. Emergency PO template gap identified and remedied.', testedById: 'u-001', nextTestDue: '2025-11-15' },
      { id: 'cth-001-2', testDate: '2023-11-20', method: 'tabletop_exercise', result: 'passed', evidenceNotes: 'All contacts verified, plan executed within timescales.', testedById: 'u-001', nextTestDue: '2024-11-20' },
    ],
    lastReviewDate: '2026-01-10',
    raisedById: 'u-001',
    raisedDate: '2023-06-01',
    lastModifiedDate: '2026-01-10',
  },

  // ── CP-0002 · Critical Machine Breakdown · Active · Test current ───────────────
  {
    id: 'cp-002',
    referenceNo: 'CP-0002',
    criticalActivity: 'CNC Machining — Line 1 (Mazak VTC-800)',
    scenario: 'Critical spindle failure or electrical fault on Mazak VTC-800 resulting in >3 day downtime.',
    ownerId: 'u-002',
    status: 'active',
    actionsToReduceEffect: '1. Notify maintenance and OEM service centre (Yamazaki Mazak UK — 4-hour response SLA). 2. Re-programme urgent jobs to Line 2 or Line 3 where feasible. 3. Assess sub-contracting for jobs incompatible with other lines. 4. Update production schedule and customer delivery ETAs.',
    responsibilities: 'Production Supervisor: job re-scheduling. Maintenance: OEM liaison and recovery timeline. QHSE: sub-contractor qualification check. Production Manager: customer communication.',
    communications: 'Internal: immediate notification to Production Manager and MD. External: customer communication within 48 hours if delivery dates at risk.',
    temporaryQualityControls: 'Verify dimensional tolerances achievable on substitute machine — first-off inspection for all re-programmed jobs. Sub-contracted components require full incoming inspection and CoC.',
    recoveryRestartCriteria: 'OEM sign-off on machine restoration. First-off parts on Line 1 inspected and conformed. PM update sign-off.',
    planLocationLink: 'SharePoint: QHSE/Contingency Plans/CP-0002-Machine-Breakdown.docx',
    testFrequency: 'annually',
    lastTestDate: '2026-01-20',
    testMethod: 'tabletop_exercise',
    testResultEvidence: 'Jan 2026 tabletop exercise: all contacts verified, job transfer matrix validated. No gaps identified.',
    nextTestDue: '2027-01-20',
    testHistory: [
      { id: 'cth-002-1', testDate: '2026-01-20', method: 'tabletop_exercise', result: 'passed', evidenceNotes: 'All contacts verified. Job transfer matrix confirmed current.', testedById: 'u-002', nextTestDue: '2027-01-20' },
      { id: 'cth-002-2', testDate: '2025-01-18', method: 'tabletop_exercise', result: 'passed_with_findings', evidenceNotes: 'OEM contact numbers outdated — updated during exercise.', testedById: 'u-002', nextTestDue: '2026-01-18' },
    ],
    lastReviewDate: '2026-01-20',
    raisedById: 'u-002',
    raisedDate: '2023-09-15',
    lastModifiedDate: '2026-01-20',
  },

  // ── CP-0003 · IT Systems Failure · Active · Test overdue ─────────────────────
  {
    id: 'cp-003',
    referenceNo: 'CP-0003',
    criticalActivity: 'ERP / MES System Availability',
    scenario: 'ERP system unavailable for >4 hours during production shift (server failure, ransomware, network outage).',
    ownerId: 'u-004',
    status: 'active',
    actionsToReduceEffect: '1. Switch to paper-based job cards (pre-printed, held in production office). 2. IT to invoke backup/recovery procedures and notify managed service provider. 3. Manual stock issues recorded on paper and reconciled on recovery. 4. Customer delivery commitments checked against paper works orders.',
    responsibilities: 'IT Manager: system recovery. Production Manager: paper fallback activation. Stores: manual issue notes. Admin: customer order status.',
    communications: 'Internal: all department heads notified immediately. External: IT managed service provider (MSP) alerted within 30 minutes.',
    temporaryQualityControls: 'All paper job cards signed off by supervisor before job start. Quality hold tags to be applied to any WIP where conformity status is uncertain at time of recovery.',
    recoveryRestartCriteria: 'ERP system fully restored and validated. Paper records reconciled against system. IT Manager sign-off.',
    planLocationLink: 'SharePoint: QHSE/Contingency Plans/CP-0003-IT-Failure.docx',
    testFrequency: 'bi_annually',
    lastTestDate: '2025-03-10',
    testMethod: 'desktop_review',
    testResultEvidence: 'Mar 2025 desktop review: paper job card stock confirmed. MSP SLA confirmed. Paper stock location added to new starters induction checklist.',
    nextTestDue: '2025-09-10',
    testHistory: [
      { id: 'cth-003-1', testDate: '2025-03-10', method: 'desktop_review', result: 'passed', evidenceNotes: 'Paper stock and MSP contacts confirmed. Location added to induction.', testedById: 'u-004', nextTestDue: '2025-09-10' },
    ],
    lastReviewDate: '2025-03-10',
    raisedById: 'u-004',
    raisedDate: '2024-01-15',
    lastModifiedDate: '2025-03-10',
  },

  // ── CP-0004 · Quality Incident / Product Hold · Monitoring ────────────────────
  {
    id: 'cp-004',
    referenceNo: 'CP-0004',
    criticalActivity: 'Product Conformity — Major Customer Quality Hold',
    scenario: 'Customer raises major quality hold or non-conformance affecting >1 batch or multiple part numbers requiring immediate investigation.',
    ownerId: 'u-001',
    status: 'monitoring',
    actionsToReduceEffect: '1. Immediately quarantine all suspect batches (quality hold tag). 2. Notify customer within 4 hours with initial containment statement. 3. Convene cross-functional team within 24 hours. 4. 8D investigation initiated. 5. Interim containment: 100% inspection on remaining stock.',
    responsibilities: 'QHSE Manager: investigation lead and customer communication. Production Manager: quarantine and containment. MD: escalation decisions. Sales: customer relationship management.',
    communications: 'Internal: immediate escalation to MD and Production Manager. External: customer dedicated contact within 4 hours. Regulatory notification if required by contract.',
    temporaryQualityControls: '100% dimensional and visual inspection on all retained/in-process stock of affected part numbers. Enhanced inspection on next 3 batches after root cause corrective action implemented.',
    recoveryRestartCriteria: 'Root cause confirmed. Corrective action implemented and verified. Customer acceptance of 8D report. Enhanced monitoring plan agreed.',
    planLocationLink: 'SharePoint: QHSE/Contingency Plans/CP-0004-Quality-Hold.docx',
    testFrequency: 'annually',
    lastTestDate: '2026-02-05',
    testMethod: 'walkthrough',
    testResultEvidence: 'Feb 2026 walkthrough with QA team: all response contacts confirmed. 8D template updated to include regulatory notification check.',
    nextTestDue: '2027-02-05',
    testHistory: [
      { id: 'cth-004-1', testDate: '2026-02-05', method: 'walkthrough', result: 'passed_with_findings', evidenceNotes: '8D template updated. Regulatory notification check added.', testedById: 'u-001', nextTestDue: '2027-02-05' },
    ],
    lastReviewDate: '2026-02-05',
    raisedById: 'u-001',
    raisedDate: '2024-03-20',
    lastModifiedDate: '2026-02-05',
  },

  // ── CP-0005 · Power Failure · Draft ──────────────────────────────────────────
  {
    id: 'cp-005',
    referenceNo: 'CP-0005',
    criticalActivity: 'Site Electrical Power Supply',
    scenario: 'Total or partial site power loss affecting CNC machines, compressor, and dust extraction systems.',
    ownerId: 'u-002',
    status: 'draft',
    actionsToReduceEffect: 'TBC — under development. Interim: controlled machine shutdown per safe stop procedures.',
    responsibilities: 'TBC',
    communications: 'TBC',
    temporaryQualityControls: 'TBC',
    recoveryRestartCriteria: 'TBC',
    testFrequency: 'annually',
    testHistory: [],
    raisedById: 'u-002',
    raisedDate: '2026-02-20',
    lastModifiedDate: '2026-02-20',
  },

  // ── CP-0006 · Fire / Evacuation · Active · Test current ──────────────────────
  {
    id: 'cp-006',
    referenceNo: 'CP-0006',
    criticalActivity: 'Site Safety — Fire and Evacuation',
    scenario: 'Fire alarm activation or confirmed fire requiring site evacuation and potential production cessation.',
    ownerId: 'u-002',
    status: 'active',
    actionsToReduceEffect: '1. Immediate controlled machine shutdown per emergency stop procedures. 2. Full site evacuation to muster points. 3. Roll call by fire wardens. 4. Emergency services notified. 5. No re-entry until fire service sign-off.',
    responsibilities: 'Fire Wardens: evacuation and roll call. MD: emergency services liaison and business recovery decisions. H&S Manager: post-incident review and notification.',
    communications: 'Internal: alarm system activation covers all areas. External: 999 immediately. Notify MD. HSE notification within 10 days if RIDDOR-reportable.',
    temporaryQualityControls: 'All in-process WIP status recorded before evacuation where safe to do so. Any WIP exposed to smoke/suppression agents placed on quality hold pending assessment.',
    recoveryRestartCriteria: 'Fire service clearance. Structural survey if applicable. Insurance assessor notified. QHSE Manager sign-off on safe restart.',
    planLocationLink: 'SharePoint: QHSE/Contingency Plans/CP-0006-Fire-Evacuation.docx',
    testFrequency: 'bi_annually',
    lastTestDate: '2026-02-12',
    testMethod: 'live_test',
    testResultEvidence: 'Feb 2026 live evacuation drill: all 47 personnel evacuated in 3m 22s. One muster point sign blocked by delivery vehicle — remedied same day. Drill record: EVAC-DRILL-FEB-2026.',
    nextTestDue: '2026-08-12',
    testHistory: [
      { id: 'cth-006-1', testDate: '2026-02-12', method: 'live_test', result: 'passed_with_findings', evidenceNotes: 'Full evacuation in 3m22s. Muster sign obstruction remedied. Record: EVAC-DRILL-FEB-2026.', testedById: 'u-002', nextTestDue: '2026-08-12' },
      { id: 'cth-006-2', testDate: '2025-08-14', method: 'live_test', result: 'passed', evidenceNotes: 'All personnel evacuated in 2m58s. No issues.', testedById: 'u-002', nextTestDue: '2026-02-14' },
    ],
    lastReviewDate: '2026-02-12',
    raisedById: 'u-002',
    raisedDate: '2023-01-10',
    lastModifiedDate: '2026-02-12',
  },
]
