import { CaretDown, Check, Copy, FileCode } from '@phosphor-icons/react';
import { useState } from 'react';
import type { ScanFinding } from '../../types';
import { useI18n } from '../../i18n';
import { SeverityBadge } from './SeverityBadge';

interface FindingCardProps {
  readonly finding: ScanFinding;
  readonly expanded: boolean;
  readonly onToggle: () => void;
}

async function copyText(value: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }
  const input = document.createElement('textarea');
  input.value = value;
  input.style.position = 'fixed';
  input.style.opacity = '0';
  document.body.append(input);
  input.select();
  const copied = document.execCommand('copy');
  input.remove();
  if (!copied) throw new Error('Copy command failed');
}

export function FindingCard({ finding, expanded, onToggle }: FindingCardProps) {
  const { messages } = useI18n();
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const copied = copyState === 'copied';
  const localizedRule = messages.rules[finding.ruleId];
  const path = finding.path || messages.finding.rootProject;
  const detailId = `finding-${finding.id.replace(/[^a-zA-Z0-9_-]/g, '-')}`;

  return (
    <article className="finding-card" data-severity={finding.severity}>
      <div className="finding-card__header">
        <button
          className="finding-card__toggle"
          type="button"
          aria-expanded={expanded}
          aria-controls={detailId}
          aria-label={expanded ? messages.finding.collapse : messages.finding.expand}
          onClick={onToggle}
        >
          <CaretDown size={17} weight="bold" aria-hidden="true" />
          <span className="finding-card__identity">
            <span className="finding-card__badges">
              <SeverityBadge severity={finding.severity} />
              <code>{finding.ruleId}</code>
            </span>
            <strong>{localizedRule.title}</strong>
            <span className="finding-card__path">
              <FileCode size={15} aria-hidden="true" />
              <span title={path}>{path}</span>
              {finding.line ? (
                <small>
                  {messages.common.lineTemplate.replace('{line}', String(finding.line))}
                </small>
              ) : null}
            </span>
          </span>
        </button>
        <button
          className="icon-button finding-card__copy"
          type="button"
          aria-label={copied ? messages.finding.copiedPath : messages.finding.copyPath}
          title={copied ? messages.finding.copiedPath : messages.finding.copyPath}
          onClick={async () => {
            try {
              await copyText(finding.path);
              setCopyState('copied');
              window.setTimeout(() => setCopyState('idle'), 1600);
            } catch {
              setCopyState('error');
            }
          }}
        >
          {copied ? (
            <Check size={17} weight="bold" aria-hidden="true" />
          ) : (
            <Copy size={17} aria-hidden="true" />
          )}
        </button>
      </div>
      {expanded ? (
        <div className="finding-card__details" id={detailId}>
          {finding.snippet ? (
            <div className="finding-detail finding-detail--snippet">
              <h4>{messages.finding.snippet}</h4>
              <pre>
                <code>{finding.snippet}</code>
              </pre>
            </div>
          ) : null}
          <div className="finding-detail">
            <h4>{messages.finding.explanation}</h4>
            <p>{localizedRule.explanation}</p>
          </div>
          <div className="finding-detail finding-detail--remediation">
            <h4>{messages.finding.remediation}</h4>
            <p>{localizedRule.remediation}</p>
          </div>
        </div>
      ) : null}
      {copyState !== 'idle' ? (
        <span
          className={`action-feedback${copyState === 'error' ? ' action-feedback--error' : ''}`}
          role={copyState === 'error' ? 'alert' : 'status'}
          aria-live="polite"
        >
          {copyState === 'error' ? messages.errors.copyFailed : messages.finding.copiedPath}
        </span>
      ) : null}
    </article>
  );
}
