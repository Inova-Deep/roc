/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useCallback, useMemo, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  type User, type Risk, type RiskSuggestion, type RiskPack,
  type Opportunity, type ContingencyPlan,
  type AppView, pathToView, viewToPath,
  REVIEW_CADENCE_DEFAULTS, isTestOverdue,
} from '../types'
import {
  MOCK_USERS, MOCK_RISKS, MOCK_SUGGESTIONS, MOCK_RISK_PACKS,
  MOCK_OPPORTUNITIES, MOCK_CONTINGENCY_PLANS,
} from '../data/mock'

// ─── Context shape ────────────────────────────────────────────────────────────

interface AppContextValue {
  // Auth / demo role switcher
  currentUser: User
  setCurrentUser: (user: User) => void
  allUsers: User[]

  // Navigation
  view: AppView
  navigate: (view: AppView) => void

  // Risks
  risks: Risk[]
  addRisk: (partial: Omit<Risk, 'id' | 'referenceNo' | 'raisedDate' | 'lastModifiedDate' | 'actions' | 'reviews' | 'approvalDecisions'>) => Risk
  updateRisk: (id: string, updates: Partial<Risk>) => void
  getRisk: (id: string) => Risk | undefined

  // Suggestions
  suggestions: RiskSuggestion[]
  addSuggestion: (partial: Pick<RiskSuggestion, 'title' | 'description' | 'location'>) => void
  updateSuggestion: (id: string, updates: Partial<RiskSuggestion>) => void

  // Risk Packs
  packs: RiskPack[]
  addPack: (partial: Omit<RiskPack, 'id' | 'createdDate' | 'lastModifiedDate' | 'version' | 'items'>) => RiskPack
  updatePack: (id: string, updates: Partial<RiskPack>) => void

  // Opportunities
  opportunities: Opportunity[]
  addOpportunity: (partial: Omit<Opportunity, 'id' | 'referenceNo' | 'raisedDate' | 'lastModifiedDate' | 'approvalDecisions' | 'score' | 'category'>) => Opportunity
  updateOpportunity: (id: string, updates: Partial<Opportunity>) => void
  getOpportunity: (id: string) => Opportunity | undefined

  // Contingency Plans
  contingencyPlans: ContingencyPlan[]
  addContingencyPlan: (partial: Omit<ContingencyPlan, 'id' | 'referenceNo' | 'raisedDate' | 'lastModifiedDate' | 'testHistory'>) => ContingencyPlan
  updateContingencyPlan: (id: string, updates: Partial<ContingencyPlan>) => void
  getContingencyPlan: (id: string) => ContingencyPlan | undefined

  // Computed dashboard stats
  stats: DashboardStats

  // Reset
  resetData: () => void
}

interface DashboardStats {
  // Risk module
  totalActive: number
  totalPublished: number
  overdueActions: number
  pendingPublishApprovals: number
  pendingClosureApprovals: number
  reviewsOverdue: number
  reviewsDueSoon: number // within 7 days
  byRating: Record<string, number>
  byCategory: Record<string, number>
  // Opportunity module
  pendingOpportunityClosureApprovals: number
  openOpportunities: number
  // Contingency module
  overdueTests: number
  activePlans: number
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function newId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

function today(): string {
  return new Date().toISOString().split('T')[0]
}

function isOverdue(dateStr: string): boolean {
  return new Date(dateStr) < new Date()
}

function isDueSoon(dateStr: string): boolean {
  const d = new Date(dateStr)
  const now = new Date()
  const in7 = new Date(now)
  in7.setDate(in7.getDate() + 7)
  return d >= now && d <= in7
}

function nextRiskRef(risks: Risk[]): string {
  const nums = risks
    .map(r => parseInt(r.referenceNo.replace('RSK-', ''), 10))
    .filter(n => !isNaN(n))
  const max = nums.length ? Math.max(...nums) : 0
  return `RSK-${String(max + 1).padStart(4, '0')}`
}

function nextOppRef(opportunities: Opportunity[]): string {
  const nums = opportunities
    .map(o => parseInt(o.referenceNo.replace('OPP-', ''), 10))
    .filter(n => !isNaN(n))
  const max = nums.length ? Math.max(...nums) : 0
  return `OPP-${String(max + 1).padStart(4, '0')}`
}

function nextCpRef(plans: ContingencyPlan[]): string {
  const nums = plans
    .map(p => parseInt(p.referenceNo.replace('CP-', ''), 10))
    .filter(n => !isNaN(n))
  const max = nums.length ? Math.max(...nums) : 0
  return `CP-${String(max + 1).padStart(4, '0')}`
}

function computeStats(
  risks: Risk[],
  opportunities: Opportunity[],
  contingencyPlans: ContingencyPlan[],
): DashboardStats {
  const publishedStatuses = ['active', 'monitoring', 'pending_closure_approval'] as const

  const byRating: Record<string, number> = {}
  const byCategory: Record<string, number> = {}

  let overdueActions = 0
  let pendingPublish = 0
  let pendingClosure = 0
  let reviewsOverdue = 0
  let reviewsDueSoon = 0
  let totalPublished = 0
  let totalActive = 0

  for (const r of risks) {
    if (r.status === 'active') totalActive++
    if (publishedStatuses.includes(r.status as typeof publishedStatuses[number])) {
      totalPublished++
      if (isOverdue(r.nextReviewDate)) reviewsOverdue++
      else if (isDueSoon(r.nextReviewDate)) reviewsDueSoon++
      const lbl = r.inherent.label
      byRating[lbl] = (byRating[lbl] ?? 0) + 1
      byCategory[r.category] = (byCategory[r.category] ?? 0) + 1
    }
    if (r.status === 'pending_publish_approval') pendingPublish++
    if (r.status === 'pending_closure_approval') pendingClosure++
    for (const a of r.actions) {
      if (a.status !== 'completed' && a.status !== 'verified' && isOverdue(a.dueDate)) {
        overdueActions++
      }
    }
  }

  // Opportunity stats
  const openOpportunityStatuses = ['active', 'in_delivery', 'pending_closure_approval']
  const openOpportunities = opportunities.filter(o => openOpportunityStatuses.includes(o.status)).length
  const pendingOpportunityClosureApprovals = opportunities.filter(o => o.status === 'pending_closure_approval').length

  // Contingency stats
  const activePlans = contingencyPlans.filter(p => p.status === 'active' || p.status === 'monitoring').length
  const overdueTests = contingencyPlans.filter(p => isTestOverdue(p)).length

  return {
    totalActive, totalPublished, overdueActions,
    pendingPublishApprovals: pendingPublish,
    pendingClosureApprovals: pendingClosure,
    reviewsOverdue, reviewsDueSoon,
    byRating, byCategory,
    pendingOpportunityClosureApprovals,
    openOpportunities,
    overdueTests,
    activePlans,
  }
}

// ─── Context ──────────────────────────────────────────────────────────────────

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const location = useLocation()
  const routerNavigate = useNavigate()

  const [currentUser, setCurrentUser] = useState<User>(MOCK_USERS[0]) // default: Expert (Sarah)
  const [risks, setRisks] = useState<Risk[]>(MOCK_RISKS)
  const [suggestions, setSuggestions] = useState<RiskSuggestion[]>(MOCK_SUGGESTIONS)
  const [packs, setPacks] = useState<RiskPack[]>(MOCK_RISK_PACKS)
  const [opportunities, setOpportunities] = useState<Opportunity[]>(MOCK_OPPORTUNITIES)
  const [contingencyPlans, setContingencyPlans] = useState<ContingencyPlan[]>(MOCK_CONTINGENCY_PLANS)

  // Navigation
  const view = useMemo(() => pathToView(location.pathname), [location.pathname])

  const navigate = useCallback((v: AppView) => {
    routerNavigate(viewToPath(v))
  }, [routerNavigate])

  // ── Risks ──────────────────────────────────────────────────────────────────

  const addRisk = useCallback((partial: Omit<Risk, 'id' | 'referenceNo' | 'raisedDate' | 'lastModifiedDate' | 'actions' | 'reviews' | 'approvalDecisions'>): Risk => {
    const cadence = REVIEW_CADENCE_DEFAULTS[partial.inherent.label]
    const nextReview = new Date()
    nextReview.setDate(nextReview.getDate() + cadence * 7)

    const risk: Risk = {
      ...partial,
      id: newId('r'),
      referenceNo: nextRiskRef(risks),
      actions: [],
      reviews: [],
      approvalDecisions: [],
      reviewCadenceWeeks: cadence,
      nextReviewDate: partial.nextReviewDate || nextReview.toISOString().split('T')[0],
      raisedDate: today(),
      lastModifiedDate: today(),
    }
    setRisks(prev => [...prev, risk])
    return risk
  }, [risks])

  const updateRisk = useCallback((id: string, updates: Partial<Risk>) => {
    setRisks(prev => prev.map(r => r.id === id ? { ...r, ...updates, lastModifiedDate: today() } : r))
  }, [])

  const getRisk = useCallback((id: string) => risks.find(r => r.id === id), [risks])

  // ── Suggestions ────────────────────────────────────────────────────────────

  const addSuggestion = useCallback((partial: Pick<RiskSuggestion, 'title' | 'description' | 'location'>) => {
    const suggestion: RiskSuggestion = {
      id: newId('s'),
      ...partial,
      submittedById: currentUser.id,
      submittedDate: today(),
      status: 'received',
    }
    setSuggestions(prev => [...prev, suggestion])
  }, [currentUser.id])

  const updateSuggestion = useCallback((id: string, updates: Partial<RiskSuggestion>) => {
    setSuggestions(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s))
  }, [])

  // ── Packs ──────────────────────────────────────────────────────────────────

  const addPack = useCallback((partial: Omit<RiskPack, 'id' | 'createdDate' | 'lastModifiedDate' | 'version' | 'items'>): RiskPack => {
    const pack: RiskPack = {
      ...partial,
      id: newId('p'),
      items: [],
      version: 1,
      createdDate: today(),
      lastModifiedDate: today(),
    }
    setPacks(prev => [...prev, pack])
    return pack
  }, [])

  const updatePack = useCallback((id: string, updates: Partial<RiskPack>) => {
    setPacks(prev => prev.map(p => p.id === id ? { ...p, ...updates, lastModifiedDate: today() } : p))
  }, [])

  // ── Opportunities ──────────────────────────────────────────────────────────

  const addOpportunity = useCallback((partial: Omit<Opportunity, 'id' | 'referenceNo' | 'raisedDate' | 'lastModifiedDate' | 'approvalDecisions' | 'score' | 'category'>): Opportunity => {
    const score = partial.feasibility * partial.benefit
    const category = score <= 5 ? 'low' : score <= 12 ? 'medium' : 'high'
    const opportunity: Opportunity = {
      ...partial,
      id: newId('opp'),
      referenceNo: nextOppRef(opportunities),
      score,
      category,
      approvalDecisions: [],
      raisedDate: today(),
      lastModifiedDate: today(),
    }
    setOpportunities(prev => [...prev, opportunity])
    return opportunity
  }, [opportunities])

  const updateOpportunity = useCallback((id: string, updates: Partial<Opportunity>) => {
    setOpportunities(prev => prev.map(o => {
      if (o.id !== id) return o
      const updated = { ...o, ...updates, lastModifiedDate: today() }
      // Recompute score/category if feasibility or benefit changed
      if (updates.feasibility !== undefined || updates.benefit !== undefined) {
        updated.score = updated.feasibility * updated.benefit
        updated.category = updated.score <= 5 ? 'low' : updated.score <= 12 ? 'medium' : 'high'
      }
      return updated
    }))
  }, [])

  const getOpportunity = useCallback((id: string) => opportunities.find(o => o.id === id), [opportunities])

  // ── Contingency Plans ──────────────────────────────────────────────────────

  const addContingencyPlan = useCallback((partial: Omit<ContingencyPlan, 'id' | 'referenceNo' | 'raisedDate' | 'lastModifiedDate' | 'testHistory'>): ContingencyPlan => {
    const plan: ContingencyPlan = {
      ...partial,
      id: newId('cp'),
      referenceNo: nextCpRef(contingencyPlans),
      testHistory: [],
      raisedDate: today(),
      lastModifiedDate: today(),
    }
    setContingencyPlans(prev => [...prev, plan])
    return plan
  }, [contingencyPlans])

  const updateContingencyPlan = useCallback((id: string, updates: Partial<ContingencyPlan>) => {
    setContingencyPlans(prev => prev.map(p => p.id === id ? { ...p, ...updates, lastModifiedDate: today() } : p))
  }, [])

  const getContingencyPlan = useCallback((id: string) => contingencyPlans.find(p => p.id === id), [contingencyPlans])

  // ── Reset ──────────────────────────────────────────────────────────────────

  const resetData = useCallback(() => {
    setRisks(MOCK_RISKS)
    setSuggestions(MOCK_SUGGESTIONS)
    setPacks(MOCK_RISK_PACKS)
    setOpportunities(MOCK_OPPORTUNITIES)
    setContingencyPlans(MOCK_CONTINGENCY_PLANS)
    setCurrentUser(MOCK_USERS[0])
    routerNavigate(viewToPath({ page: 'dashboard' }))
  }, [routerNavigate])

  // ── Computed stats ──────────────────────────────────────────────────────────

  const stats = computeStats(risks, opportunities, contingencyPlans)

  const value: AppContextValue = {
    currentUser, setCurrentUser, allUsers: MOCK_USERS,
    view, navigate,
    risks, addRisk, updateRisk, getRisk,
    suggestions, addSuggestion, updateSuggestion,
    packs, addPack, updatePack,
    opportunities, addOpportunity, updateOpportunity, getOpportunity,
    contingencyPlans, addContingencyPlan, updateContingencyPlan, getContingencyPlan,
    stats,
    resetData,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>')
  return ctx
}

// ─── Role permission helpers (call from any component) ───────────────────────

export function canPublishDirectly(label: string): boolean {
  return !['very_high', 'extreme'].includes(label)
}

export function canCloseDirectly(label: string): boolean {
  return ['very_low', 'low', 'medium'].includes(label)
}
