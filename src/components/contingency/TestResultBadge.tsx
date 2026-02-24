import type { TestResult } from '@/types'

interface TestResultBadgeProps {
  result: TestResult
}

const CLASS_MAP: Record<TestResult, string> = {
  passed:               'badge badge-success',
  passed_with_findings: 'badge badge-warning',
  failed:               'badge badge-critical',
}

const LABEL_MAP: Record<TestResult, string> = {
  passed:               'Passed',
  passed_with_findings: 'Passed with Findings',
  failed:               'Failed',
}

export function TestResultBadge({ result }: TestResultBadgeProps) {
  return <span className={CLASS_MAP[result]}>{LABEL_MAP[result]}</span>
}
