import { Files, HourglassSimple, Prohibit, SkipForward } from '@phosphor-icons/react';
import type { CSSProperties } from 'react';
import type { ReadinessStatus, ScanReport } from '../../types';
import { useI18n } from '../../i18n';

interface ScoreSummaryProps {
  readonly report: ScanReport;
  readonly coverageIncomplete?: boolean;
}

function formatDuration(durationMs: number, milliseconds: string, seconds: string) {
  return durationMs < 1000
    ? `${Math.max(0, Math.round(durationMs))} ${milliseconds}`
    : `${(durationMs / 1000).toFixed(durationMs < 10_000 ? 1 : 0)} ${seconds}`;
}

function statusDescriptionKey(status: ReadinessStatus) {
  if (status === 'Ready') return 'readyDescription' as const;
  if (status === 'Review') return 'reviewDescription' as const;
  if (status === 'Risky') return 'riskyDescription' as const;
  return 'stopDescription' as const;
}

export function ScoreSummary({ report, coverageIncomplete = false }: ScoreSummaryProps) {
  const { messages } = useI18n();
  const scoreStyle = {
    '--score-angle': `${Math.max(0, Math.min(100, report.score)) * 3.6}deg`,
  } as CSSProperties;
  const fileStats = [
    [Files, messages.results.stats.scanned, report.stats.scannedFiles, 'scanned-count'],
    [Prohibit, messages.results.stats.ignored, report.stats.ignoredFiles, 'ignored-count'],
    [SkipForward, messages.results.stats.skipped, report.stats.skippedFiles, 'skipped-count'],
    [
      HourglassSimple,
      messages.results.stats.duration,
      formatDuration(
        report.stats.durationMs,
        messages.results.milliseconds,
        messages.results.seconds,
      ),
      'duration-count',
    ],
  ] as const;

  const findingStats = [
    ['critical', messages.results.stats.critical, report.stats.findings.critical, 'critical-count'],
    ['warning', messages.results.stats.warning, report.stats.findings.warning, 'warning-count'],
    ['notice', messages.results.stats.notice, report.stats.findings.notice, 'notice-count'],
  ] as const;

  return (
    <div className="report-overview" data-status={report.status.toLowerCase()}>
      <section className="score-panel" aria-label={messages.results.scoreLabel}>
        <div
          className="score-ring"
          style={scoreStyle}
          role="img"
          aria-label={`${messages.results.scoreLabel}: ${report.score} / 100`}
          data-testid="score"
        >
          <div className="score-ring__inner">
            <strong data-testid="score-value">{report.score}</strong>
            <span>/ 100</span>
          </div>
        </div>
        <div className="score-panel__copy">
          <span>{messages.results.scoreLabel}</span>
          <h3 data-testid="status-value">{messages.status[report.status]}</h3>
          <p>
            {coverageIncomplete
              ? messages.coverage.scoreCaveat
              : messages.status[statusDescriptionKey(report.status)]}
          </p>
        </div>
      </section>

      <section className="report-metrics" aria-label={messages.results.heading}>
        <div className="report-metrics__files">
          {fileStats.map(([Icon, label, value, testId]) => (
            <div className="metric" key={label}>
              <Icon size={18} weight="duotone" aria-hidden="true" />
              <span>{label}</span>
              <strong data-testid={testId}>{value}</strong>
            </div>
          ))}
        </div>
        <div className="report-metrics__findings">
          {findingStats.map(([severity, label, value, testId]) => (
            <div className="finding-metric" data-severity={severity} key={severity}>
              <span>{label}</span>
              <strong data-testid={testId}>{value}</strong>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
