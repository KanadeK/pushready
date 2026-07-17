import { BracketsCurly, DownloadSimple, FileMd } from '@phosphor-icons/react';
import { useState } from 'react';
import { useI18n } from '../../i18n';

interface ExportPanelProps {
  readonly onMarkdown: () => void;
  readonly onJson: () => void;
}

export function ExportPanel({ onMarkdown, onJson }: ExportPanelProps) {
  const { messages } = useI18n();
  const [error, setError] = useState<string | null>(null);
  const runDownload = (download: () => void) => {
    try {
      download();
      setError(null);
    } catch {
      setError(messages.errors.downloadFailed);
    }
  };
  return (
    <section className="utility-panel export-panel" aria-labelledby="export-title">
      <div className="utility-panel__heading">
        <span aria-hidden="true">
          <DownloadSimple size={21} weight="duotone" />
        </span>
        <div>
          <h2 id="export-title">{messages.export.heading}</h2>
          <p>{messages.export.description}</p>
        </div>
      </div>
      <div className="export-panel__actions">
        <button
          className="button button--primary"
          data-testid="export-markdown"
          type="button"
          onClick={() => runDownload(onMarkdown)}
        >
          <FileMd size={18} weight="fill" aria-hidden="true" />
          {messages.export.markdown}
        </button>
        <button
          className="button button--secondary"
          data-testid="export-json"
          type="button"
          onClick={() => runDownload(onJson)}
        >
          <BracketsCurly size={18} weight="bold" aria-hidden="true" />
          {messages.export.json}
        </button>
      </div>
      {error ? (
        <span className="action-feedback action-feedback--error" role="alert" aria-live="polite">
          {error}
        </span>
      ) : null}
      <small>{messages.export.disclaimer}</small>
    </section>
  );
}
