import type { ReadinessStatus, RuleId, Severity } from '../types';

export const SEVERITY_PENALTIES: Readonly<Record<Severity, number>> = Object.freeze({
  critical: 20,
  warning: 6,
  notice: 2,
  passed: 0,
});

export const PER_RULE_SEVERITY_CAPS: Readonly<Record<Severity, number>> = Object.freeze({
  critical: 40,
  warning: 18,
  notice: 6,
  passed: 0,
});

export interface ScoredFinding {
  readonly ruleId: RuleId;
  readonly severity: Severity;
}

export function calculateScore(findings: readonly ScoredFinding[]): number {
  const counts = new Map<string, { severity: Severity; count: number }>();

  for (const finding of findings) {
    const key = `${finding.ruleId}:${finding.severity}`;
    const existing = counts.get(key);
    counts.set(key, {
      severity: finding.severity,
      count: (existing?.count ?? 0) + 1,
    });
  }

  let deductions = 0;
  for (const { severity, count } of counts.values()) {
    deductions += Math.min(count * SEVERITY_PENALTIES[severity], PER_RULE_SEVERITY_CAPS[severity]);
  }

  return Math.max(0, Math.min(100, 100 - deductions));
}

export function getReadinessStatus(score: number): ReadinessStatus {
  const boundedScore = Math.max(0, Math.min(100, score));
  if (boundedScore >= 90) return 'Ready';
  if (boundedScore >= 70) return 'Review';
  if (boundedScore >= 40) return 'Risky';
  return 'Stop';
}
