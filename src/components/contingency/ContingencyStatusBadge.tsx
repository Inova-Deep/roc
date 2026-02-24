import type { ContingencyStatus } from '@/types'

interface ContingencyStatusBadgeProps {
  status: ContingencyStatus
}

const CLASS_MAP: Record<ContingencyStatus, string> = {
  draft:      'badge badge-neutral',
  active:     'badge badge-success',
  monitoring: 'badge badge-info',
  archived:   'badge badge-neutral',
  suspended:  'badge badge-warning',
}

const LABEL_MAP: Record<ContingencyStatus, string> = {
  draft:      'Draft',
  active:     'Active',
  monitoring: 'Monitoring',
  archived:   'Archived',
  suspended:  'Suspended',
}

export function ContingencyStatusBadge({ status }: ContingencyStatusBadgeProps) {
  return <span className={CLASS_MAP[status]}>{LABEL_MAP[status]}</span>
}
