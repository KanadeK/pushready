import { FileMagnifyingGlass, X } from '@phosphor-icons/react';
import type { ScanProgress } from '../types';
import { useI18n } from '../i18n';

interface ScanProgressPanelProps {
  readonly progress: ScanProgress;
  readonly onCancel: () => void;
}

export function ScanProgressPanel({ progress, onCancel }: ScanProgressPanelProps) {
  const { messages } = useI18n();
  const phaseLabel =
    progress.phase === 'preparing'
      ? messages.scan.preparing
      : progress.phase === 'finalizing'
        ? messages.scan.analyzing
        : messages.scan.reading;

  return (
    <section
      className="progress-panel"
      data-testid="scan-progress"
      aria-labelledby="scan-progress-title"
      aria-live="polite"
    >
      <div className="progress-panel__header">
        <span className="progress-panel__icon" aria-hidden="true">
          <FileMagnifyingGlass size={23} weight="duotone" />
        </span>
        <div>
          <h2 id="scan-progress-title">{phaseLabel}</h2>
          <p>{messages.scan.localOnly}</p>
        </div>
        <strong>{Math.round(progress.percentage)}%</strong>
      </div>
      <progress aria-label={messages.scan.progressLabel} max={100} value={progress.percentage} />
      <div className="progress-panel__meta">
        <span>
          {messages.scan.processed} {progress.completedFiles} / {progress.totalFiles}
        </span>
        {progress.currentPath ? (
          <code title={progress.currentPath}>{progress.currentPath}</code>
        ) : null}
      </div>
      <button className="button button--danger-ghost" type="button" onClick={onCancel}>
        <X size={16} weight="bold" aria-hidden="true" />
        {messages.common.cancel}
      </button>
    </section>
  );
}
