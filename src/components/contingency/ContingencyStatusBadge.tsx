import type { ContingencyStatus } from '@/types'

const STATUS_CLASS: Record<ContingencyStatus, string> = {
  draft: 'badge badge-neutral',
  active: 'badge badge-success',
  monitoring: 'badge badge-primary',
  archived: 'badge badge-neutral',
  suspended: 'badge badge-warning',
}

const STATUS_LABELS: Record<ContingencyStatus, string> = {
  draft: 'Draft',
  active: 'Active',
  monitoring: 'Monitoring',
  archived: 'Archived',
  suspended: 'Suspended',
}

interface ContingencyStatusBadgeProps {
  status: ContingencyStatus
}

export function ContingencyStatusBadge({ status }: ContingencyStatusBadgeProps) {
  return (
    <span className={STATUS_CLASS[status]}>
      {STATUS_LABELS[status]}
    </span>
  )
}
