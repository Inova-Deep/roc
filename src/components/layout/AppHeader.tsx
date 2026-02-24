import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink,
  BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { useApp } from '@/context/AppContext'
import { ROLE_LABELS } from '@/types'
import type { AppPage } from '@/types'

type BreadcrumbEntry = { label: string; page?: AppPage }

function getBreadcrumbs(page: AppPage): BreadcrumbEntry[] {
  switch (page) {
    case 'dashboard':            return [{ label: 'Dashboard' }]
    case 'register':             return [{ label: 'Risk Register' }]
    case 'register-detail':      return [{ label: 'Risk Register', page: 'register' }, { label: 'Risk Detail' }]
    case 'suggestions':          return [{ label: 'Risk Register', page: 'register' }, { label: 'Suggestions' }]
    case 'confidential-risks':   return [{ label: 'Risk Register', page: 'register' }, { label: 'Confidential' }]
    case 'opportunity-register': return [{ label: 'Opportunities' }, { label: 'Register' }]
    case 'opportunity-detail':   return [{ label: 'Opportunities' }, { label: 'Detail' }]
    case 'contingency-register': return [{ label: 'Contingency Plans' }, { label: 'Register' }]
    case 'contingency-detail':   return [{ label: 'Contingency Plans' }, { label: 'Detail' }]
    case 'approvals':            return [{ label: 'Approvals' }]
    case 'risk-packs':           return [{ label: 'Risk Packs' }]
    case 'risk-pack-detail':     return [{ label: 'Risk Packs', page: 'risk-packs' }, { label: 'Pack Detail' }]
    case 'actions':              return [{ label: 'Actions' }]
    case 'reports':              return [{ label: 'Reports' }]
    case 'admin':                return [{ label: 'Admin' }]
    default:                     return [{ label: 'DML QHSE' }]
  }
}

export function AppHeader() {
  const { view, navigate, currentUser } = useApp()
  const crumbs = getBreadcrumbs(view.page)

  return (
    <header className="app-header">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <SidebarTrigger />
        <Breadcrumb>
          <BreadcrumbList>
            {crumbs.map((crumb, i) => (
              <span key={crumb.label} style={{ display: 'contents' }}>
                {i > 0 && <BreadcrumbSeparator />}
                <BreadcrumbItem>
                  {i < crumbs.length - 1 && crumb.page ? (
                    <BreadcrumbLink
                      onClick={() => navigate({ page: crumb.page! })}
                      style={{ cursor: 'pointer' }}
                    >
                      {crumb.label}
                    </BreadcrumbLink>
                  ) : (
                    <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                  )}
                </BreadcrumbItem>
              </span>
            ))}
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div className="header-user">
        <Avatar style={{ width: 32, height: 32 }}>
          <AvatarFallback style={{ fontSize: '0.75rem', fontWeight: 600 }}>
            {currentUser.initials}
          </AvatarFallback>
        </Avatar>
        <div>
          <p className="user-name">{currentUser.name}</p>
          <p className="user-role-badge">{ROLE_LABELS[currentUser.role]}</p>
        </div>
      </div>
    </header>
  )
}
