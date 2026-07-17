import { Check, Copy, FileCode, Stack } from '@phosphor-icons/react';
import { useState } from 'react';
import type { GitignoreSuggestion, TechStackDetection } from '../../types';
import { useI18n } from '../../i18n';

interface GitignorePanelProps {
  readonly suggestions: readonly GitignoreSuggestion[];
  readonly stacks: readonly TechStackDetection[];
}

export function GitignorePanel({ suggestions, stacks }: GitignorePanelProps) {
  const { messages } = useI18n();
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const copied = copyState === 'copied';
  const suggestionText = suggestions.map(({ pattern }) => pattern).join('\n');
  const localizeSource = (source: string) => {
    if (source.startsWith('Tech: ')) {
      return `${messages.gitignore.techSource}: ${source.slice('Tech: '.length)}`;
    }
    if (/^PR\d{3}$/.test(source)) return `${messages.gitignore.ruleSource}: ${source}`;
    return source;
  };

  return (
    <section
      className="utility-panel gitignore-panel"
      data-testid="gitignore-suggestions"
      aria-labelledby="gitignore-title"
    >
      <div className="utility-panel__heading">
        <span aria-hidden="true">
          <FileCode size={21} weight="duotone" />
        </span>
        <div>
          <h2 id="gitignore-title">{messages.gitignore.heading}</h2>
          <p>{messages.gitignore.description}</p>
        </div>
      </div>
      {stacks.length > 0 ? (
        <div className="stack-list">
          <span>
            <Stack size={15} aria-hidden="true" />
            {messages.gitignore.detected}
          </span>
          <div>
            {stacks.map((stack) => (
              <strong key={stack.id}>{stack.name}</strong>
            ))}
          </div>
        </div>
      ) : null}
      {suggestions.length > 0 ? (
        <>
          <pre className="gitignore-code">
            <code>{suggestionText}</code>
          </pre>
          <div className="suggestion-sources">
            {suggestions.map((suggestion) => (
              <div key={suggestion.pattern}>
                <code>{suggestion.pattern}</code>
                <span>
                  {messages.gitignore.source}:{' '}
                  {suggestion.sources.map(localizeSource).join(', ') ||
                    messages.gitignore.fallbackSource}
                </span>
              </div>
            ))}
          </div>
          <button
            className="button button--secondary"
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(suggestionText);
                setCopyState('copied');
                window.setTimeout(() => setCopyState('idle'), 1600);
              } catch {
                setCopyState('error');
              }
            }}
          >
            {copied ? (
              <Check size={16} weight="bold" aria-hidden="true" />
            ) : (
              <Copy size={16} aria-hidden="true" />
            )}
            {copied ? messages.gitignore.copied : messages.gitignore.copy}
          </button>
        </>
      ) : (
        <p className="utility-panel__empty">{messages.gitignore.empty}</p>
      )}
      {copyState !== 'idle' ? (
        <span
          className={`action-feedback${copyState === 'error' ? ' action-feedback--error' : ''}`}
          role={copyState === 'error' ? 'alert' : 'status'}
          aria-live="polite"
        >
          {copyState === 'error' ? messages.errors.copyFailed : messages.gitignore.copied}
        </span>
      ) : null}
    </section>
  );
}
