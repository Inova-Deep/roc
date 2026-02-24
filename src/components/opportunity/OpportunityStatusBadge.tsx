import type { OpportunityStatus } from '@/types'
import { OPPORTUNITY_STATUS_LABELS } from '@/types'

interface OpportunityStatusBadgeProps {
  status: OpportunityStatus
}

const STATUS_CLASS: Record<OpportunityStatus, string> = {
  draft: 'badge badge-neutral',
  active: 'badge badge-primary',
  in_delivery: 'badge badge-opportunity-delivery',
  pending_closure_approval: 'badge badge-warning',
  closed: 'badge badge-success',
  archived: 'badge badge-neutral',
}

export function OpportunityStatusBadge({ status }: OpportunityStatusBadgeProps) {
  return (
    <span className={STATUS_CLASS[status]}>
      {OPPORTUNITY_STATUS_LABELS[status]}
    </span>
  )
}
