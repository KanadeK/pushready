import type { ScanFinding, ScanReport, ScanSkip, Severity } from '../types';
import { redactSensitiveText } from './redaction';

const severityOrder: readonly Severity[] = ['critical', 'warning', 'notice', 'passed'];

export function exportReportAsJson(report: ScanReport, indentation = 2): string {
  const safeReport = sanitizeReport(report);
  const safeIndentation = Math.max(0, Math.min(10, Math.trunc(indentation)));
  return `${JSON.stringify(safeReport, undefined, safeIndentation)}\n`;
}

export function exportReportAsMarkdown(report: ScanReport): string {
  const safeReport = sanitizeReport(report);
  const lines: string[] = [
    `# PushReady report - ${escapeMarkdown(safeReport.projectName)}`,
    '',
    `- Scanned: ${escapeMarkdown(safeReport.metadata.scannedAt)}`,
    `- PushReady: v${escapeMarkdown(safeReport.metadata.pushReadyVersion)}`,
    `- Score: **${safeReport.score}/100 (${safeReport.status})**`,
    `- Scan complete: ${safeReport.metadata.cancelled ? 'No (cancelled)' : 'Yes'}`,
    '',
    '## Statistics',
    '',
    '| Metric | Count |',
    '| --- | ---: |',
    `| Total files | ${safeReport.stats.totalFiles} |`,
    `| Processed files | ${safeReport.stats.processedFiles} |`,
    `| Text files scanned | ${safeReport.stats.scannedFiles} |`,
    `| Ignored files | ${safeReport.stats.ignoredFiles} |`,
    `| Skipped files | ${safeReport.stats.skippedFiles} |`,
    `| Read failures | ${safeReport.stats.failedFiles} |`,
    `| Critical findings | ${safeReport.stats.findings.critical} |`,
    `| Warning findings | ${safeReport.stats.findings.warning} |`,
    `| Notice findings | ${safeReport.stats.findings.notice} |`,
    `| Duration | ${safeReport.stats.durationMs} ms |`,
    '',
    '## Findings',
    '',
  ];

  if (safeReport.findings.length === 0) {
    lines.push('No issues were found by the enabled heuristic checks.', '');
  } else {
    for (const severity of severityOrder) {
      const findings = safeReport.findings.filter((finding) => finding.severity === severity);
      if (findings.length === 0) continue;
      lines.push(`### ${capitalize(severity)}`, '');
      for (const finding of findings) appendFinding(lines, finding);
    }
  }

  lines.push('## Detected technology stacks', '');
  if (safeReport.stacks.length === 0) {
    lines.push('No supported technology stack marker was detected.', '');
  } else {
    for (const stack of safeReport.stacks) {
      lines.push(
        `- **${escapeMarkdown(stack.name)}** - ${stack.evidence.map(formatCode).join(', ')}`,
      );
    }
    lines.push('');
  }

  lines.push('## Suggested .gitignore additions', '');
  if (safeReport.gitignoreSuggestions.length === 0) {
    lines.push('No new patterns are suggested.', '');
  } else {
    lines.push('```gitignore');
    for (const suggestion of safeReport.gitignoreSuggestions) {
      lines.push(`# ${suggestion.sources.join(', ')}`, suggestion.pattern);
    }
    lines.push('```', '');
  }

  lines.push('## Skipped files', '');
  if (safeReport.skips.length === 0) {
    lines.push('No files were skipped.', '');
  } else {
    for (const skip of safeReport.skips) appendSkip(lines, skip);
    lines.push('');
  }

  lines.push(
    '## Disclaimer',
    '',
    'PushReady is a heuristic release-readiness aid, not a security certification. False positives and false negatives are possible; use dedicated secret scanning and professional review where appropriate.',
    '',
  );

  return lines.join('\n');
}

function appendFinding(lines: string[], finding: ScanFinding): void {
  const location = `${finding.path}${finding.line === undefined ? '' : `:${finding.line}`}`;
  lines.push(
    `#### ${finding.ruleId} - ${escapeMarkdown(finding.title)}`,
    '',
    `- File: ${formatCode(location)}`,
    `- Why: ${escapeMarkdown(finding.explanation)}`,
    `- Fix: ${escapeMarkdown(finding.remediation)}`,
  );
  if (finding.snippet) lines.push(`- Snippet: ${formatCode(finding.snippet)}`);
  lines.push('');
}

function appendSkip(lines: string[], skip: ScanSkip): void {
  lines.push(
    `- ${formatCode(skip.path)} - ${escapeMarkdown(skip.reason)}: ${escapeMarkdown(skip.detail)}`,
  );
}

function sanitizeReport(report: ScanReport): ScanReport {
  return {
    schemaVersion: '1.0',
    projectName: redactSensitiveText(report.projectName),
    findings: report.findings.map((finding) => ({
      ...finding,
      id: redactSensitiveText(finding.id),
      path: redactSensitiveText(finding.path),
      title: redactSensitiveText(finding.title),
      explanation: redactSensitiveText(finding.explanation),
      remediation: redactSensitiveText(finding.remediation),
      ...(finding.snippet === undefined ? {} : { snippet: redactSensitiveText(finding.snippet) }),
    })),
    stats: {
      ...report.stats,
      findings: { ...report.stats.findings },
    },
    score: report.score,
    status: report.status,
    metadata: {
      ...report.metadata,
      scannedAt: redactSensitiveText(report.metadata.scannedAt),
      limits: { ...report.metadata.limits },
    },
    skips: report.skips.map((skip) => ({
      ...skip,
      path: redactSensitiveText(skip.path),
      detail: redactSensitiveText(skip.detail),
    })),
    stacks: report.stacks.map((stack) => ({
      ...stack,
      name: redactSensitiveText(stack.name),
      evidence: stack.evidence.map(redactSensitiveText),
    })),
    gitignoreSuggestions: report.gitignoreSuggestions.map((suggestion) => ({
      pattern: redactSensitiveText(suggestion.pattern),
      sources: suggestion.sources.map(redactSensitiveText),
    })),
  };
}

function escapeMarkdown(value: string): string {
  return value.replaceAll('\\', '\\\\').replaceAll('|', '\\|').replace(/\r?\n/g, ' ');
}

function formatCode(value: string): string {
  return `\`${escapeMarkdown(value).replaceAll('`', '\\`')}\``;
}

function capitalize(value: string): string {
  return `${value.slice(0, 1).toUpperCase()}${value.slice(1)}`;
}
