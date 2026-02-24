import { Badge } from '@/components/ui/badge'
import type { ReactNode } from 'react'

interface PlaceholderPageProps {
  title: string
  description: string
  icon: ReactNode
  moduleName?: string
}

export function PlaceholderPage({ title, description, icon, moduleName }: PlaceholderPageProps) {
  return (
    <div className="placeholder-page">
      <div className="placeholder-card">
        <div className="placeholder-icon">{icon}</div>
        <h2 className="placeholder-title">{title}</h2>
        <p className="placeholder-desc">{description}</p>
        {moduleName && (
          <Badge variant="secondary">{moduleName}</Badge>
        )}
      </div>
    </div>
  )
}
