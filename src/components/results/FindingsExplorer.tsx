import {
  ArrowsDownUp,
  CaretDoubleDown,
  CaretDoubleUp,
  MagnifyingGlass,
  X,
} from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import type { RuleId, ScanFinding, Severity } from '../../types';
import { useI18n } from '../../i18n';
import { FindingCard } from './FindingCard';
import { SuccessState } from './SuccessState';

type SeverityFilter = Severity | 'all';
type SortMode = 'severity' | 'path' | 'rule';

const severityOrder: Record<Severity, number> = {
  critical: 0,
  warning: 1,
  notice: 2,
  passed: 3,
};

interface FindingsExplorerProps {
  readonly findings: readonly ScanFinding[];
  readonly partial?: boolean;
}

export function FindingsExplorer({ findings, partial = false }: FindingsExplorerProps) {
  const { messages } = useI18n();
  const [severity, setSeverity] = useState<SeverityFilter>('all');
  const [rule, setRule] = useState<RuleId | 'all'>('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortMode>('severity');
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());

  const rules = useMemo(
    () => [...new Set(findings.map((finding) => finding.ruleId))].sort(),
    [findings],
  );
  const severityCounts = useMemo(
    () => ({
      all: findings.length,
      critical: findings.filter((finding) => finding.severity === 'critical').length,
      warning: findings.filter((finding) => finding.severity === 'warning').length,
      notice: findings.filter((finding) => finding.severity === 'notice').length,
      passed: findings.filter((finding) => finding.severity === 'passed').length,
    }),
    [findings],
  );
  const visibleFindings = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    const filtered = findings.filter(
      (finding) =>
        (severity === 'all' || finding.severity === severity) &&
        (rule === 'all' || finding.ruleId === rule) &&
        (!query || finding.path.toLocaleLowerCase().includes(query)),
    );
    return [...filtered].sort((left, right) => {
      if (sort === 'path') return left.path.localeCompare(right.path);
      if (sort === 'rule')
        return left.ruleId.localeCompare(right.ruleId) || left.path.localeCompare(right.path);
      return (
        severityOrder[left.severity] - severityOrder[right.severity] ||
        left.path.localeCompare(right.path)
      );
    });
  }, [findings, rule, search, severity, sort]);

  if (findings.length === 0) {
    return (
      <section className="findings-section" aria-labelledby="findings-title">
        <div className="section-heading section-heading--compact">
          <h2 id="findings-title">{messages.filters.heading}</h2>
          <span>0 {messages.filters.countLabel}</span>
        </div>
        <SuccessState partial={partial} />
      </section>
    );
  }

  const allVisibleExpanded =
    visibleFindings.length > 0 && visibleFindings.every((finding) => expanded.has(finding.id));
  const hasActiveFilters = severity !== 'all' || rule !== 'all' || search.length > 0;
  const severities: readonly SeverityFilter[] = ['all', 'critical', 'warning', 'notice', 'passed'];

  return (
    <section className="findings-section" aria-labelledby="findings-title">
      <div className="section-heading section-heading--compact">
        <h2 id="findings-title">{messages.filters.heading}</h2>
        <span aria-live="polite">
          {visibleFindings.length} {messages.filters.countLabel}
        </span>
      </div>
      <div className="findings-toolbar">
        <div
          className="severity-filter"
          data-testid="severity-filter"
          role="group"
          aria-label={messages.filters.severityLabel}
        >
          {severities.map((value) => (
            <button
              key={value}
              type="button"
              data-severity={value}
              aria-pressed={severity === value}
              aria-label={`${messages.severity[value]} ${severityCounts[value]}`}
              onClick={() => setSeverity(value)}
            >
              <span>{messages.severity[value]}</span>
              <strong>{severityCounts[value]}</strong>
            </button>
          ))}
        </div>
        <div className="filter-grid">
          <label className="field field--search">
            <span>{messages.filters.searchLabel}</span>
            <span className="field__control">
              <MagnifyingGlass size={17} aria-hidden="true" />
              <input
                data-testid="path-search"
                type="search"
                value={search}
                placeholder={messages.filters.searchPlaceholder}
                onChange={(event) => setSearch(event.target.value)}
              />
            </span>
          </label>
          <label className="field">
            <span>{messages.filters.ruleLabel}</span>
            <select
              data-testid="rule-filter"
              value={rule}
              onChange={(event) => setRule(event.target.value as RuleId | 'all')}
            >
              <option value="all">{messages.filters.allRules}</option>
              {rules.map((ruleId) => (
                <option key={ruleId} value={ruleId}>
                  {ruleId} - {messages.rules[ruleId].title}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{messages.filters.sortLabel}</span>
            <span className="field__control field__control--select">
              <ArrowsDownUp size={17} aria-hidden="true" />
              <select value={sort} onChange={(event) => setSort(event.target.value as SortMode)}>
                <option value="severity">{messages.filters.severityFirst}</option>
                <option value="path">{messages.filters.pathAscending}</option>
                <option value="rule">{messages.filters.ruleAscending}</option>
              </select>
            </span>
          </label>
        </div>
        <div className="toolbar-actions">
          {hasActiveFilters ? (
            <button
              className="button button--quiet"
              type="button"
              onClick={() => {
                setSeverity('all');
                setRule('all');
                setSearch('');
              }}
            >
              <X size={15} weight="bold" aria-hidden="true" />
              {messages.filters.reset}
            </button>
          ) : (
            <span />
          )}
          <button
            className="button button--quiet"
            type="button"
            onClick={() => {
              setExpanded(
                allVisibleExpanded
                  ? new Set()
                  : new Set(visibleFindings.map((finding) => finding.id)),
              );
            }}
          >
            {allVisibleExpanded ? (
              <CaretDoubleUp size={15} aria-hidden="true" />
            ) : (
              <CaretDoubleDown size={15} aria-hidden="true" />
            )}
            {allVisibleExpanded ? messages.filters.collapseAll : messages.filters.expandAll}
          </button>
        </div>
      </div>

      {visibleFindings.length > 0 ? (
        <div className="findings-list">
          {visibleFindings.map((finding) => (
            <FindingCard
              key={finding.id}
              finding={finding}
              expanded={expanded.has(finding.id)}
              onToggle={() => {
                setExpanded((current) => {
                  const next = new Set(current);
                  if (next.has(finding.id)) next.delete(finding.id);
                  else next.add(finding.id);
                  return next;
                });
              }}
            />
          ))}
        </div>
      ) : (
        <div className="filter-empty">
          <MagnifyingGlass size={26} weight="duotone" aria-hidden="true" />
          <h3>{messages.filters.noMatch}</h3>
          <p>{messages.filters.noMatchHint}</p>
        </div>
      )}
    </section>
  );
}
