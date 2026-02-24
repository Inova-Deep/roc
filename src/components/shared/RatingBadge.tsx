import type { RatingLabel } from '@/types'
import { RATING_LABEL_DISPLAY } from '@/types'

const RATING_COLORS: Record<RatingLabel, { bg: string; color: string }> = {
  very_low:  { bg: 'oklch(0.96 0.03 162)', color: 'oklch(0.42 0.08 162)' },
  low:       { bg: 'oklch(0.94 0.05 145)', color: 'oklch(0.38 0.09 145)' },
  medium:    { bg: 'oklch(0.95 0.06 88)',  color: 'oklch(0.50 0.10 85)'  },
  high:      { bg: 'oklch(0.92 0.07 55)',  color: 'oklch(0.44 0.12 52)'  },
  very_high: { bg: 'oklch(0.88 0.09 30)',  color: 'oklch(0.42 0.14 28)'  },
  extreme:   { bg: 'oklch(0.65 0.13 22)',  color: 'oklch(0.98 0 0)'      },
}

interface RatingBadgeProps {
  label: RatingLabel
  score?: number
}

export function RatingBadge({ label, score }: RatingBadgeProps) {
  const { bg, color } = RATING_COLORS[label]
  return (
    <span
      className="badge"
      style={{ background: bg, color }}
    >
      {RATING_LABEL_DISPLAY[label]}{score !== undefined ? ` · ${score}` : ''}
    </span>
  )
}

export { RATING_COLORS }
