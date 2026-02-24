import type { RiskStatus } from '@/types'
import { STATUS_LABELS } from '@/types'

const STATUS_CLASS: Record<RiskStatus, string> = {
  draft:                    'badge badge-neutral',
  pending_publish_approval: 'badge badge-warning',
  active:                   'badge badge-success',
  monitoring:               'badge badge-primary',
  pending_closure_approval: 'badge badge-warning',
  closed:                   'badge badge-neutral',
  archived:                 'badge badge-neutral',
}

interface StatusBadgeProps {
  status: RiskStatus
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span className={STATUS_CLASS[status]}>
      {STATUS_LABELS[status]}
    </span>
  )
}
