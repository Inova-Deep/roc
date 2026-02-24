import {
  Lightbulb, Lock, TrendingUp,
  CheckCircle2, FolderOpen, ListChecks, BarChart2, Settings,
} from 'lucide-react'
import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { PlaceholderPage } from '@/components/shared/PlaceholderPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { RiskDetailPage } from '@/pages/RiskDetailPage'
import { ContingencyRegister } from '@/components/contingency/ContingencyRegister'
import { ContingencyDetail } from '@/components/contingency/ContingencyDetail'

function ContingencyDetailRoute() {
  const { contingencyId } = useParams<{ contingencyId: string }>()
  if (!contingencyId) return <Navigate to="/contingency/register" replace />
  return <ContingencyDetail planId={contingencyId} />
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
      <Route
        path="/risk/suggestions"
        element={(
          <PlaceholderPage
            title="Risk Suggestions"
            description="Reporter intake queue and Expert triage."
            icon={<Lightbulb className="placeholder-icon" />}
            moduleName="Coming Soon"
          />
        )}
      />
      <Route
        path="/risk/confidential"
        element={(
          <PlaceholderPage
            title="Confidential Risks"
            description="Restricted view of confidential risk items."
            icon={<Lock className="placeholder-icon" />}
            moduleName="Coming Soon"
          />
        )}
      />

      <Route path="/opportunities" element={<Navigate to="/opportunities/register" replace />} />
      <Route
        path="/opportunities/register"
        element={(
          <PlaceholderPage
            title="Opportunity Register"
            description="F×B scored opportunity register with lifecycle management."
            icon={<TrendingUp className="placeholder-icon" />}
            moduleName="Opportunity Register"
          />
        )}
      />
      <Route
        path="/opportunities/:opportunityId"
        element={(
          <PlaceholderPage
            title="Opportunity Detail"
            description="Full opportunity detail with scoring, implementation, and approvals."
            icon={<TrendingUp className="placeholder-icon" />}
            moduleName="Opportunity Register"
          />
        )}
      />

      <Route path="/contingency" element={<Navigate to="/contingency/register" replace />} />
      <Route path="/contingency/register" element={<ContingencyRegister />} />
      <Route path="/contingency/:contingencyId" element={<ContingencyDetailRoute />} />

      <Route
        path="/approvals"
        element={(
          <PlaceholderPage
            title="Approval Queue"
            description="Register-agnostic approval queue covering Risk publish, closure, and Opportunity closure."
            icon={<CheckCircle2 className="placeholder-icon" />}
            moduleName="Coming Soon"
          />
        )}
      />

      <Route
        path="/risk-packs"
        element={(
          <PlaceholderPage
            title="Risk Packs"
            description="Build and manage client/job-specific risk packs from closed risks."
            icon={<FolderOpen className="placeholder-icon" />}
            moduleName="Coming Soon"
          />
        )}
      />
      <Route
        path="/risk-packs/:packId"
        element={(
          <PlaceholderPage
            title="Risk Pack Detail"
            description="Pack builder — select risks, tailor, and generate."
            icon={<FolderOpen className="placeholder-icon" />}
            moduleName="Coming Soon"
          />
        )}
      />

      <Route
        path="/actions"
        element={(
          <PlaceholderPage
            title="Actions"
            description="Unified action tracker across Risk, Opportunities, and Contingency Plans."
            icon={<ListChecks className="placeholder-icon" />}
            moduleName="Coming Soon"
          />
        )}
      />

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
