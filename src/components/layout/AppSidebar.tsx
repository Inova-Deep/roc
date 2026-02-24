import { useState } from 'react'
import {
  LayoutDashboard, Shield, Lightbulb, Lock, TrendingUp, Layers,
  CheckCircle2, FolderOpen, ListChecks, BarChart2, Settings, RotateCcw,
} from 'lucide-react'
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup,
  SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
} from '@/components/ui/sidebar'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { toast } from 'sonner'
import { useApp } from '@/context/AppContext'
import type { AppPage } from '@/types'
import { ROLE_LABELS } from '@/types'

interface NavItemProps {
  icon: React.ReactNode
  label: string
  page: AppPage
  badgeCount?: number
  badgeVariant?: 'warning' | 'critical'
  activePage: AppPage
  onNavigate: (page: AppPage) => void
}

function NavItem({ icon, label, page, badgeCount, badgeVariant, activePage, onNavigate }: NavItemProps) {
  const isActive = activePage === page
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={isActive}
        onClick={() => onNavigate(page)}
        className={isActive ? 'nav-item nav-item-active' : 'nav-item'}
      >
        {icon}
        <span>{label}</span>
        {badgeCount !== undefined && badgeCount > 0 && (
          <Badge
            variant="secondary"
            className={badgeVariant === 'critical' ? 'badge badge-critical' : 'badge badge-warning'}
          >
            {badgeCount}
          </Badge>
        )}
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

export function AppSidebar() {
  const { view, navigate, currentUser, setCurrentUser, allUsers, stats, resetData } = useApp()
  const activePage = view.page

  const [resetOpen, setResetOpen] = useState(false)

  function onNavigate(page: AppPage) {
    navigate({ page })
  }

  const totalApprovalsBadge =
    stats.pendingPublishApprovals + stats.pendingClosureApprovals + stats.pendingOpportunityClosureApprovals

  const canSeeConfidential =
    currentUser.role === 'expert' || currentUser.role === 'approver' || currentUser.role === 'admin'

  const canSeeAdmin = currentUser.role === 'admin'

  const receivedSuggestions = 0 // will be wired from context in suggestions page

  return (
    <Sidebar>
      {/* Brand */}
      <div style={{ padding: '1rem 1.25rem 0.5rem', borderBottom: 'var(--border-subtle)' }}>
        <span style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-heading)' }}>
          DML QHSE
        </span>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-caption)', display: 'block' }}>
          Deep Manufacturing Ltd
        </span>
      </div>

      <SidebarContent>
        {/* Dashboard */}
        <SidebarGroup>
          <SidebarMenu>
            <NavItem
              icon={<LayoutDashboard className="icon-sm" />}
              label="Dashboard"
              page="dashboard"
              activePage={activePage}
              onNavigate={onNavigate}
            />
          </SidebarMenu>
        </SidebarGroup>

        <Separator />

        {/* Registers */}
        <SidebarGroup>
          <SidebarGroupLabel className="nav-section-title">Registers</SidebarGroupLabel>

          {/* Risk sub-group */}
          <p className="nav-sub-label">Risk</p>
          <SidebarMenu>
            <NavItem
              icon={<Shield className="icon-sm" />}
              label="Risk Register"
              page="register"
              activePage={activePage}
              onNavigate={onNavigate}
            />
            <NavItem
              icon={<Lightbulb className="icon-sm" />}
              label="Risk Suggestions"
              page="suggestions"
              badgeCount={receivedSuggestions}
              badgeVariant="warning"
              activePage={activePage}
              onNavigate={onNavigate}
            />
            {canSeeConfidential && (
              <NavItem
                icon={<Lock className="icon-sm" />}
                label="Confidential Risks"
                page="confidential-risks"
                activePage={activePage}
                onNavigate={onNavigate}
              />
            )}
          </SidebarMenu>

          {/* Opportunities sub-group */}
          <p className="nav-sub-label">Opportunities</p>
          <SidebarMenu>
            <NavItem
              icon={<TrendingUp className="icon-sm" />}
              label="Opportunity Register"
              page="opportunity-register"
              activePage={activePage}
              onNavigate={onNavigate}
            />
          </SidebarMenu>

          {/* Contingency Plans sub-group */}
          <p className="nav-sub-label">Contingency Plans</p>
          <SidebarMenu>
            <NavItem
              icon={<Layers className="icon-sm" />}
              label="Contingency Plans"
              page="contingency-register"
              badgeCount={stats.overdueTests}
              badgeVariant="critical"
              activePage={activePage}
              onNavigate={onNavigate}
            />
          </SidebarMenu>
        </SidebarGroup>

        <Separator />

        {/* Cross-register */}
        <SidebarGroup>
          <SidebarMenu>
            <NavItem
              icon={<CheckCircle2 className="icon-sm" />}
              label="Approvals"
              page="approvals"
              badgeCount={totalApprovalsBadge}
              badgeVariant="warning"
              activePage={activePage}
              onNavigate={onNavigate}
            />
            <NavItem
              icon={<FolderOpen className="icon-sm" />}
              label="Risk Packs"
              page="risk-packs"
              activePage={activePage}
              onNavigate={onNavigate}
            />
            <NavItem
              icon={<ListChecks className="icon-sm" />}
              label="Actions"
              page="actions"
              badgeCount={stats.overdueActions}
              badgeVariant="critical"
              activePage={activePage}
              onNavigate={onNavigate}
            />
            <NavItem
              icon={<BarChart2 className="icon-sm" />}
              label="Reports"
              page="reports"
              activePage={activePage}
              onNavigate={onNavigate}
            />
          </SidebarMenu>
        </SidebarGroup>

        {canSeeAdmin && (
          <>
            <Separator />
            <SidebarGroup>
              <SidebarGroupLabel className="nav-section-title">System</SidebarGroupLabel>
              <SidebarMenu>
                <NavItem
                  icon={<Settings className="icon-sm" />}
                  label="Admin"
                  page="admin"
                  activePage={activePage}
                  onNavigate={onNavigate}
                />
              </SidebarMenu>
            </SidebarGroup>
          </>
        )}
      </SidebarContent>

      {/* Footer */}
      <SidebarFooter>
        <div className="sidebar-footer">
          {/* Role switcher */}
          <div>
            <p style={{ fontSize: '0.6875rem', color: 'var(--text-caption)', marginBottom: '0.25rem' }}>
              Viewing as
            </p>
            <Select
              value={currentUser.id}
              onValueChange={(id) => {
                const user = allUsers.find(u => u.id === id)
                if (user) setCurrentUser(user)
              }}
            >
              <SelectTrigger style={{ fontSize: '0.8125rem' }}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {allUsers.map(u => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name} ({ROLE_LABELS[u.role]})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Reset demo data */}
          <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm" style={{ width: '100%', justifyContent: 'center' }}>
                <RotateCcw className="icon-xs" />
                Reset Demo Data
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Reset demo data?</AlertDialogTitle>
                <AlertDialogDescription>
                  All changes will be discarded and original mock data will be restored.
                  The app will return to the Dashboard.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    resetData()
                    toast.success('Demo data reset.')
                  }}
                >
                  Reset
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <p className="demo-mode-label">Demo mode · Data resets on refresh</p>
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}
