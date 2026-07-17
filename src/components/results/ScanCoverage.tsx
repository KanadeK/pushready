import { EyeSlash, WarningCircle } from '@phosphor-icons/react';
import type { ScanSkip, ScanSkipReason } from '../../types';
import type { BrowserImportFailure } from '../../utils/browserFiles';
import { useI18n } from '../../i18n';
import { hasMaterialCoverageGap } from './coverageState';

type ReasonMessageKey =
  'ignored' | 'binary' | 'tooLargeToRead' | 'readError' | 'fileLimit' | 'cancelled';

const reasonMessageKeys: Readonly<Record<ScanSkipReason, ReasonMessageKey>> = {
  ignored: 'ignored',
  binary: 'binary',
  'too-large-to-read': 'tooLargeToRead',
  'read-error': 'readError',
  'file-limit': 'fileLimit',
  cancelled: 'cancelled',
};

interface ScanCoverageProps {
  readonly skips: readonly ScanSkip[];
  readonly importFailures?: readonly BrowserImportFailure[];
}

export function ScanCoverage({ skips, importFailures = [] }: ScanCoverageProps) {
  const { messages } = useI18n();
  const coverageEntries: readonly ScanSkip[] = [
    ...skips,
    ...importFailures.map((failure) => ({
      ...failure,
      reason: 'read-error' as const,
    })),
  ];
  if (coverageEntries.length === 0) return null;

  const incomplete = hasMaterialCoverageGap(skips, importFailures);
  const reasonCounts = new Map<ScanSkipReason, number>();
  for (const skip of coverageEntries) {
    reasonCounts.set(skip.reason, (reasonCounts.get(skip.reason) ?? 0) + 1);
  }
  const Icon = incomplete ? WarningCircle : EyeSlash;

  return (
    <section
      className="coverage-panel"
      data-incomplete={incomplete}
      data-testid="scan-coverage"
      aria-labelledby="scan-coverage-title"
    >
      <div className="coverage-panel__heading">
        <span className="coverage-panel__icon" aria-hidden="true">
          <Icon size={23} weight="fill" />
        </span>
        <div>
          <h2 id="scan-coverage-title">
            {incomplete ? messages.coverage.incompleteHeading : messages.coverage.excludedHeading}
          </h2>
          <p>
            {incomplete
              ? messages.coverage.incompleteDescription
              : messages.coverage.excludedDescription}
          </p>
        </div>
        <strong>
          {messages.coverage.skippedCount}: {coverageEntries.length}
        </strong>
      </div>

      <div className="coverage-reasons" aria-label={messages.coverage.evidenceLabel}>
        {[...reasonCounts].map(([reason, count]) => {
          const reasonCopy = messages.coverage.reasons[reasonMessageKeys[reason]];
          return (
            <span key={reason} data-reason={reason}>
              {reasonCopy.label} <strong>{count}</strong>
            </span>
          );
        })}
      </div>

      <ul className="coverage-list" aria-label={messages.coverage.evidenceLabel}>
        {coverageEntries.map((skip, index) => {
          const reasonCopy = messages.coverage.reasons[reasonMessageKeys[skip.reason]];
          return (
            <li key={`${skip.reason}:${skip.path}:${index}`}>
              <div>
                <code>{skip.path}</code>
                <span data-reason={skip.reason}>{reasonCopy.label}</span>
              </div>
              <p>{reasonCopy.description}</p>
              <small>{skip.detail}</small>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
