// ─── Primitive enums ─────────────────────────────────────────────────────────

export type RiskStatus =
  | 'draft'
  | 'pending_publish_approval'
  | 'active'
  | 'monitoring'
  | 'pending_closure_approval'
  | 'closed'
  | 'archived'

export type RatingLabel = 'very_low' | 'low' | 'medium' | 'high' | 'very_high' | 'extreme'

export type LikelihoodScore = 1 | 2 | 3 | 4 | 5
export type ImpactScore = 1 | 2 | 3 | 4 | 5

export type RiskCategory =
  | 'health_safety'
  | 'environment'
  | 'quality'
  | 'compliance'
  | 'operational'
  | 'financial'
  | 'reputational'

export type UserRole = 'viewer' | 'reporter' | 'expert' | 'approver' | 'admin'
export type ActionStatus = 'draft' | 'in_progress' | 'completed' | 'verified'
export type SuggestionStatus = 'received' | 'needs_more_info' | 'converted' | 'rejected'
export type PackStatus = 'draft' | 'submitted' | 'revised'

// ─── Navigation ───────────────────────────────────────────────────────────────
// Three-module app: Risk (built), Opportunities (placeholder), Contingency (placeholder)

export type AppPage =
  // Top-level
  | 'dashboard'
  // Risk module (fully built)
  | 'register'
  | 'register-detail'
  | 'suggestions'
  | 'confidential-risks'
  // Opportunities module (placeholder — docs/opportunity/ to be populated)
  | 'opportunity-register'
  | 'opportunity-detail'
  // Contingency Plans module (placeholder — docs/contingency/ to be populated)
  | 'contingency-register'
  | 'contingency-detail'
  // Cross-register top-level sections
  | 'approvals'        // register-agnostic: publish + closure queues
  | 'risk-packs'
  | 'risk-pack-detail'
  | 'actions'          // unified action tracker across all three registers
  | 'reports'
  | 'admin'

export interface AppView {
  page: AppPage
  riskId?: string
  packId?: string
  opportunityId?: string
  contingencyId?: string
}

function normalisePath(pathname: string): string {
  const trimmed = pathname.trim()
  if (!trimmed) return '/'
  const collapsed = trimmed.replace(/\/+/g, '/')
  if (collapsed !== '/' && collapsed.endsWith('/')) return collapsed.slice(0, -1)
  return collapsed
}

export function viewToPath(view: AppView): string {
  switch (view.page) {
    case 'dashboard':
      return '/'
    case 'register':
      return '/risk/register'
    case 'register-detail':
      if (view.riskId === 'new') return '/risk/register/new'
      if (view.riskId) return `/risk/register/${encodeURIComponent(view.riskId)}`
      return '/risk/register'
    case 'suggestions':
      return '/risk/suggestions'
    case 'confidential-risks':
      return '/risk/confidential'
    case 'opportunity-register':
      return '/opportunities/register'
    case 'opportunity-detail':
      if (view.opportunityId) return `/opportunities/${encodeURIComponent(view.opportunityId)}`
      return '/opportunities/register'
    case 'contingency-register':
      return '/contingency/register'
    case 'contingency-detail':
      if (view.contingencyId) return `/contingency/${encodeURIComponent(view.contingencyId)}`
      return '/contingency/register'
    case 'approvals':
      return '/approvals'
    case 'risk-packs':
      return '/risk-packs'
    case 'risk-pack-detail':
      if (view.packId) return `/risk-packs/${encodeURIComponent(view.packId)}`
      return '/risk-packs'
    case 'actions':
      return '/actions'
    case 'reports':
      return '/reports'
    case 'admin':
      return '/admin'
    default:
      return '/'
  }
}

export function pathToView(pathname: string): AppView {
  const path = normalisePath(pathname)

  if (path === '/' || path === '/dashboard') return { page: 'dashboard' }
  if (path === '/risk/register') return { page: 'register' }
  if (path === '/risk/register/new') return { page: 'register-detail', riskId: 'new' }
  if (path.startsWith('/risk/register/')) {
    const riskId = decodeURIComponent(path.slice('/risk/register/'.length))
    return riskId ? { page: 'register-detail', riskId } : { page: 'register' }
  }
  if (path === '/risk/suggestions') return { page: 'suggestions' }
  if (path === '/risk/confidential') return { page: 'confidential-risks' }

  if (path === '/opportunities/register') return { page: 'opportunity-register' }
  if (path.startsWith('/opportunities/')) {
    const opportunityId = decodeURIComponent(path.slice('/opportunities/'.length))
    return opportunityId ? { page: 'opportunity-detail', opportunityId } : { page: 'opportunity-register' }
  }

  if (path === '/contingency/register') return { page: 'contingency-register' }
  if (path.startsWith('/contingency/')) {
    const contingencyId = decodeURIComponent(path.slice('/contingency/'.length))
    return contingencyId ? { page: 'contingency-detail', contingencyId } : { page: 'contingency-register' }
  }

  if (path === '/approvals') return { page: 'approvals' }
  if (path === '/risk-packs') return { page: 'risk-packs' }
  if (path.startsWith('/risk-packs/')) {
    const packId = decodeURIComponent(path.slice('/risk-packs/'.length))
    return packId ? { page: 'risk-pack-detail', packId } : { page: 'risk-packs' }
  }
  if (path === '/actions') return { page: 'actions' }
  if (path === '/reports') return { page: 'reports' }
  if (path === '/admin') return { page: 'admin' }

  return { page: 'dashboard' }
}

// ─── User ─────────────────────────────────────────────────────────────────────

export interface User {
  id: string
  name: string
  initials: string
  role: UserRole
  department: string
  email: string
}

// ─── Evidence ─────────────────────────────────────────────────────────────────

export interface EvidenceItem {
  id: string
  name: string
  type: 'photo' | 'document' | 'inspection_record' | 'training_log' | 'certificate' | 'other'
  uploadedById: string
  uploadedDate: string
  association: 'action' | 'closure'
}

// ─── Mitigation Action ────────────────────────────────────────────────────────

export interface MitigationAction {
  id: string
  title: string
  description: string
  assigneeId: string
  dueDate: string
  status: ActionStatus
  evidence: EvidenceItem[]
  completedDate?: string
  waivedRationale?: string
}

// ─── Risk Assessment (inherent or residual) ───────────────────────────────────

export interface RiskAssessment {
  likelihood: LikelihoodScore
  impactQ: ImpactScore
  impactH: ImpactScore
  impactS: ImpactScore
  impactE: ImpactScore
  overallImpact: ImpactScore // max(Q, H, S, E)
  label: RatingLabel
  score: number // likelihood × overallImpact
}

// ─── Review record ────────────────────────────────────────────────────────────

export interface RiskReview {
  id: string
  reviewedById: string
  reviewedDate: string
  contextChanged: boolean
  scoringUpdateNeeded: boolean
  controlEffectivenessNotes: string
  newActionsRequired: boolean
  nextReviewDate: string
}

// ─── Approval Decision ────────────────────────────────────────────────────────

export interface ApprovalDecision {
  id: string
  type: 'publish' | 'closure'
  requestedById: string
  requestedDate: string
  decidedById?: string
  decidedDate?: string
  decision?: 'approved' | 'rejected'
  notes?: string
}

// ─── Core Risk entity ─────────────────────────────────────────────────────────

export interface Risk {
  id: string
  referenceNo: string
  title: string
  description: string
  category: RiskCategory
  site: string
  area?: string
  process?: string
  project?: string
  ownerId: string
  status: RiskStatus
  isConfidential: boolean
  confidentialReason?: string
  inherent: RiskAssessment
  residual?: RiskAssessment
  existingControls: string
  actions: MitigationAction[]
  reviews: RiskReview[]
  approvalDecisions: ApprovalDecision[]
  reviewCadenceWeeks: number
  nextReviewDate: string
  raisedById: string
  raisedDate: string
  lastModifiedDate: string
  closureNotes?: string
}

// ─── Risk Suggestion (intake) ─────────────────────────────────────────────────

export interface RiskSuggestion {
  id: string
  title: string
  description: string
  location?: string
  submittedById: string
  submittedDate: string
  status: SuggestionStatus
  expertNotes?: string
  requestedInfoDetails?: string
  convertedToRiskId?: string
  rejectedRationale?: string
}

// ─── Risk Pack ────────────────────────────────────────────────────────────────

export interface RiskPackItem {
  id: string
  sourceRiskId: string
  applicabilityNotes: string
  jobResponsibleRole: string
  additionalMitigations?: string
  jobResidualAssessment?: RiskAssessment
}

export interface RiskPack {
  id: string
  name: string
  clientName: string
  projectIdentifier: string
  site: string
  documentType: 'RAM' | 'Risk Assessment' | 'Client Template'
  ownerId: string
  status: PackStatus
  items: RiskPackItem[]
  createdDate: string
  lastModifiedDate: string
  version: number
  confidentialityLevel: 'internal' | 'client_confidential' | 'public'
}

// ─── Lookup tables ────────────────────────────────────────────────────────────

export const RISK_MATRIX: Record<LikelihoodScore, Record<ImpactScore, RatingLabel>> = {
  1: { 1: 'very_low', 2: 'very_low', 3: 'low',      4: 'low',      5: 'medium'   },
  2: { 1: 'very_low', 2: 'low',      3: 'low',      4: 'medium',   5: 'medium'   },
  3: { 1: 'low',      2: 'low',      3: 'medium',   4: 'high',     5: 'high'     },
  4: { 1: 'low',      2: 'medium',   3: 'high',     4: 'high',     5: 'very_high'},
  5: { 1: 'medium',   2: 'high',     3: 'very_high',4: 'very_high',5: 'extreme'  },
}

export function getRatingLabel(likelihood: LikelihoodScore, impact: ImpactScore): RatingLabel {
  return RISK_MATRIX[likelihood][impact]
}

export function buildAssessment(
  L: LikelihoodScore,
  Q: ImpactScore, H: ImpactScore, S: ImpactScore, E: ImpactScore,
): RiskAssessment {
  const overall = Math.max(Q, H, S, E) as ImpactScore
  return {
    likelihood: L,
    impactQ: Q, impactH: H, impactS: S, impactE: E,
    overallImpact: overall,
    label: getRatingLabel(L, overall),
    score: L * overall,
  }
}

export const RATING_LABEL_DISPLAY: Record<RatingLabel, string> = {
  very_low: 'Very Low',
  low:      'Low',
  medium:   'Medium',
  high:     'High',
  very_high:'Very High',
  extreme:  'Extreme',
}

/** Highest severity first */
export const RATING_LABEL_ORDER: RatingLabel[] = [
  'extreme', 'very_high', 'high', 'medium', 'low', 'very_low',
]

export const RATING_LABEL_RANK: Record<RatingLabel, number> = {
  extreme: 6, very_high: 5, high: 4, medium: 3, low: 2, very_low: 1,
}

export const LIKELIHOOD_LABELS: Record<LikelihoodScore, string> = {
  1: 'Rare',
  2: 'Unlikely',
  3: 'Moderate',
  4: 'Likely',
  5: 'Almost Certain',
}

export const IMPACT_LABELS: Record<ImpactScore, string> = {
  1: 'Insignificant',
  2: 'Minor',
  3: 'Significant',
  4: 'Major',
  5: 'Severe',
}

export const CATEGORY_LABELS: Record<RiskCategory, string> = {
  health_safety: 'Health & Safety',
  environment:   'Environment',
  quality:       'Quality',
  compliance:    'Compliance',
  operational:   'Operational',
  financial:     'Financial',
  reputational:  'Reputational',
}

export const STATUS_LABELS: Record<RiskStatus, string> = {
  draft:                     'Draft',
  pending_publish_approval:  'Pending Publish Approval',
  active:                    'Active',
  monitoring:                'Monitoring',
  pending_closure_approval:  'Pending Closure Approval',
  closed:                    'Closed',
  archived:                  'Archived',
}

export const ACTION_STATUS_LABELS: Record<ActionStatus, string> = {
  draft:      'Draft',
  in_progress:'In Progress',
  completed:  'Completed',
  verified:   'Verified',
}

export const SUGGESTION_STATUS_LABELS: Record<SuggestionStatus, string> = {
  received:        'Received',
  needs_more_info: 'Needs More Info',
  converted:       'Converted',
  rejected:        'Rejected',
}

export const ROLE_LABELS: Record<UserRole, string> = {
  viewer:   'Viewer',
  reporter: 'Reporter',
  expert:   'Expert',
  approver: 'Approver',
  admin:    'Admin',
}

/** Default review cadence in weeks per rating label */
export const REVIEW_CADENCE_DEFAULTS: Record<RatingLabel, number> = {
  very_low:  52,
  low:       26,
  medium:    13,
  high:       4,
  very_high:  2,
  extreme:    1,
}

/** Governance rules */
export function requiresPublishApproval(label: RatingLabel): boolean {
  return label === 'very_high' || label === 'extreme'
}

export function requiresClosureApproval(label: RatingLabel): boolean {
  return label === 'high' || label === 'very_high' || label === 'extreme'
}

export function requiresEvidence(label: RatingLabel): boolean {
  return RATING_LABEL_RANK[label] >= RATING_LABEL_RANK['medium']
}

// ─── Opportunities module ─────────────────────────────────────────────────────

export type OpportunityStatus =
  | 'draft'
  | 'active'
  | 'in_delivery'
  | 'pending_closure_approval'
  | 'closed'
  | 'archived'

export type OpportunityCategory = 'low' | 'medium' | 'high'
export type FeasibilityScore = 1 | 2 | 3 | 4 | 5
export type BenefitScore = 1 | 2 | 3 | 4 | 5

export interface OpportunityApprovalDecision {
  id: string
  type: 'closure'
  requestedById: string
  requestedDate: string
  decidedById?: string
  decidedDate?: string
  decision?: 'approved' | 'rejected'
  notes?: string
}

/** Excel-aligned fields per docs/opportunity/tech.md §9 */
export interface Opportunity {
  id: string
  referenceNo: string             // e.g. "OPP-0001"
  dateIdentified: string
  processFunction: string
  description: string
  feasibility: FeasibilityScore
  benefit: BenefitScore
  score: number                   // F×B, computed
  category: OpportunityCategory   // derived from score bands
  implementationPlan?: string     // "Actions/Implementation"
  ownerId: string
  targetDueDate?: string
  conformityCheckPass?: boolean
  requiresMOC: boolean
  mocRef?: string
  benefitVerificationEvidence?: string
  status: OpportunityStatus
  dateClosedImplemented?: string
  lastReviewDate?: string
  notes?: string
  approvalDecisions: OpportunityApprovalDecision[]
  raisedById: string
  raisedDate: string
  lastModifiedDate: string
}

export function getOpportunityCategory(score: number): OpportunityCategory {
  if (score <= 5) return 'low'
  if (score <= 12) return 'medium'
  return 'high'
}

export function buildOpportunity(f: FeasibilityScore, b: BenefitScore): { score: number; category: OpportunityCategory } {
  const score = f * b
  return { score, category: getOpportunityCategory(score) }
}

export const FEASIBILITY_LABELS: Record<FeasibilityScore, string> = {
  1: 'Not Feasible',
  2: 'Constrained',
  3: 'Achievable',
  4: 'Straightforward',
  5: 'Ready',
}

export const BENEFIT_LABELS: Record<BenefitScore, string> = {
  1: 'Minor',
  2: 'Low',
  3: 'Moderate',
  4: 'High',
  5: 'Critical',
}

export const OPPORTUNITY_STATUS_LABELS: Record<OpportunityStatus, string> = {
  draft:                    'Draft',
  active:                   'Active',
  in_delivery:              'In Delivery',
  pending_closure_approval: 'Pending Closure Approval',
  closed:                   'Closed / Implemented',
  archived:                 'Archived',
}

export const OPPORTUNITY_CATEGORY_LABELS: Record<OpportunityCategory, string> = {
  low:    'Low',
  medium: 'Medium',
  high:   'High',
}

export const OPPORTUNITY_CATEGORY_RANK: Record<OpportunityCategory, number> = {
  low: 1, medium: 2, high: 3,
}

// ─── Contingency Plans module ─────────────────────────────────────────────────

export type ContingencyStatus = 'draft' | 'active' | 'monitoring' | 'archived' | 'suspended'
export type TestFrequency = 'monthly' | 'quarterly' | 'bi_annually' | 'annually'
export type TestMethod = 'tabletop_exercise' | 'live_test' | 'walkthrough' | 'desktop_review' | 'simulation'
export type TestResult = 'passed' | 'passed_with_findings' | 'failed'

export interface ContingencyTestRecord {
  id: string
  testDate: string
  method: TestMethod
  result: TestResult
  evidenceNotes: string
  testedById: string
  nextTestDue: string
}

/** Excel-aligned fields per docs/contingency/tech.md §4 */
export interface ContingencyPlan {
  id: string
  referenceNo: string           // e.g. "CP-0001"
  criticalActivity: string
  scenario: string              // "Scenario / Trigger"
  ownerId: string
  status: ContingencyStatus
  actionsToReduceEffect: string
  responsibilities: string      // "Responsibilities/Authorities"
  communications: string        // "Internal & External Communication"
  temporaryQualityControls: string
  recoveryRestartCriteria: string
  planLocationLink?: string
  testFrequency: TestFrequency
  lastTestDate?: string
  testMethod?: TestMethod
  testResultEvidence?: string
  nextTestDue?: string
  testHistory: ContingencyTestRecord[]
  lastReviewDate?: string
  notes?: string
  raisedById: string
  raisedDate: string
  lastModifiedDate: string
}

/** Derived: overdue test = nextTestDue < today AND status is active/monitoring */
export function isTestOverdue(plan: ContingencyPlan): boolean {
  if (!plan.nextTestDue) return false
  if (plan.status !== 'active' && plan.status !== 'monitoring') return false
  return new Date(plan.nextTestDue) < new Date()
}

export const CONTINGENCY_STATUS_LABELS: Record<ContingencyStatus, string> = {
  draft:      'Draft',
  active:     'Active',
  monitoring: 'Monitoring',
  archived:   'Archived',
  suspended:  'Suspended',
}

export const TEST_FREQUENCY_LABELS: Record<TestFrequency, string> = {
  monthly:      'Monthly',
  quarterly:    'Quarterly (3 months)',
  bi_annually:  'Bi-annually (6 months)',
  annually:     'Annually (12 months)',
}

export const TEST_METHOD_LABELS: Record<TestMethod, string> = {
  tabletop_exercise: 'Tabletop Exercise',
  live_test:         'Live Test',
  walkthrough:       'Walkthrough',
  desktop_review:    'Desktop Review',
  simulation:        'Simulation',
}

export const TEST_RESULT_LABELS: Record<TestResult, string> = {
  passed:               'Passed',
  passed_with_findings: 'Passed with Findings',
  failed:               'Failed',
}
