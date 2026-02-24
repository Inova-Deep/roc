import type { TestResult } from '@/types'

const RESULT_CLASS: Record<TestResult, string> = {
    passed: 'badge badge-success',
    passed_with_findings: 'badge badge-warning',
    failed: 'badge badge-critical',
}

const RESULT_LABELS: Record<TestResult, string> = {
    passed: 'Passed',
    passed_with_findings: 'Passed with Findings',
    failed: 'Failed',
}

interface TestResultBadgeProps {
    result: TestResult
}

export function TestResultBadge({ result }: TestResultBadgeProps) {
    return (
        <span className={RESULT_CLASS[result]}>
            {RESULT_LABELS[result]}
        </span>
    )
}
