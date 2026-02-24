import type { OpportunityCategory } from '@/types'

interface CategoryBadgeProps {
  category: OpportunityCategory
  score?: number
}

const CATEGORY_BASE_TEXT: Record<OpportunityCategory, string> = {
  low: 'Low (1-5)',
  medium: 'Medium (6-12)',
  high: 'High (13-25)',
}

const CATEGORY_CLASS: Record<OpportunityCategory, string> = {
  low: 'badge badge-primary',
  medium: 'badge badge-warning',
  high: 'badge badge-success',
}

export function CategoryBadge({ category, score }: CategoryBadgeProps) {
  return (
    <span className={CATEGORY_CLASS[category]}>
      {score !== undefined ? `${CATEGORY_BASE_TEXT[category].split(' ')[0]} · ${score}` : CATEGORY_BASE_TEXT[category]}
    </span>
  )
}
