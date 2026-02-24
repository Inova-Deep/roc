import {
  BarChart2, Settings,
} from 'lucide-react'
import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { PlaceholderPage } from '@/components/shared/PlaceholderPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { RiskDetailPage } from '@/pages/RiskDetailPage'
import { SuggestionsPage } from '@/pages/SuggestionsPage'
import { ConfidentialRisksPage } from '@/pages/ConfidentialRisksPage'
import { OpportunityRegister } from '@/pages/OpportunityRegisterPage'
import { OpportunityDetail } from '@/pages/OpportunityDetailPage'
import { ContingencyRegister } from '@/pages/ContingencyRegisterPage'
import { ContingencyDetail } from '@/pages/ContingencyDetailPage'
import { ApprovalsPage } from '@/pages/ApprovalsPage'
import { RiskPacksPage } from '@/pages/RiskPacksPage'
import { RiskPackDetailPage } from '@/pages/RiskPackDetailPage'
import { ActionsPage } from '@/pages/ActionsPage'

function RiskPackDetailRoute() {
  const { packId } = useParams<{ packId: string }>()
  if (!packId) return <Navigate to="/risk-packs" replace />
  return <RiskPackDetailPage packId={packId} />
}

function ContingencyDetailRoute() {
  const { contingencyId } = useParams<{ contingencyId: string }>()
  if (!contingencyId) return <Navigate to="/contingency" replace />
  return <ContingencyDetail planId={contingencyId} />
}

function OpportunityDetailRoute() {
  const { opportunityId } = useParams<{ opportunityId: string }>()
  if (!opportunityId) return <Navigate to="/opportunities/register" replace />
  return <OpportunityDetail oppId={opportunityId} />
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/dashboard" element={<Navigate to="/" replace />} />

      <Route path="/risk" element={<Navigate to="/risk/register" replace />} />
      <Route path="/risk/register" element={<RegisterPage />} />
      <Route path="/risk/register/new" element={<RiskDetailPage />} />
      <Route path="/risk/register/:riskId" element={<RiskDetailPage />} />
      <Route path="/risk/suggestions" element={<SuggestionsPage />} />
      <Route path="/risk/confidential" element={<ConfidentialRisksPage />} />

      <Route path="/opportunities" element={<Navigate to="/opportunities/register" replace />} />
      <Route path="/opportunities/register" element={<OpportunityRegister />} />
      <Route path="/opportunities/:opportunityId" element={<OpportunityDetailRoute />} />

      <Route path="/contingency" element={<ContingencyRegister />} />
      <Route path="/contingency/:contingencyId" element={<ContingencyDetailRoute />} />

      <Route path="/approvals" element={<ApprovalsPage />} />

      <Route path="/risk-packs" element={<RiskPacksPage />} />
      <Route path="/risk-packs/:packId" element={<RiskPackDetailRoute />} />

      <Route path="/actions" element={<ActionsPage />} />

      <Route
        path="/reports"
        element={(
          <PlaceholderPage
            title="Reports"
            description="Risk heatmap, trends, compliance dashboard, and export centre."
            icon={<BarChart2 className="placeholder-icon" />}
            moduleName="Coming Soon"
          />
        )}
      />

      <Route
        path="/admin"
        element={(
          <PlaceholderPage
            title="Admin"
            description="Matrix configuration, reference lists, users, roles, and audit log."
            icon={<Settings className="placeholder-icon" />}
            moduleName="Coming Soon"
          />
        )}
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AppShell>
      <AppRoutes />
    </AppShell>
  )
}
