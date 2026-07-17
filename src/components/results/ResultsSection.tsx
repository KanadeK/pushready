import { ArrowCounterClockwise } from '@phosphor-icons/react';
import type { ScanReport } from '../../types';
import type { BrowserImportFailure } from '../../utils/browserFiles';
import { useI18n } from '../../i18n';
import { ExportPanel } from './ExportPanel';
import { FindingsExplorer } from './FindingsExplorer';
import { GitignorePanel } from './GitignorePanel';
import { ScoreSummary } from './ScoreSummary';
import { ScanCoverage } from './ScanCoverage';
import { hasMaterialCoverageGap } from './coverageState';

interface ResultsSectionProps {
  readonly report: ScanReport;
  readonly importFailures?: readonly BrowserImportFailure[];
  readonly onReset: () => void;
  readonly onExportMarkdown: () => void;
  readonly onExportJson: () => void;
}

export function ResultsSection({
  report,
  importFailures = [],
  onReset,
  onExportMarkdown,
  onExportJson,
}: ResultsSectionProps) {
  const { messages } = useI18n();
  const coverageIncomplete = hasMaterialCoverageGap(report.skips, importFailures);

  return (
    <section className="results" data-testid="results" aria-labelledby="results-title">
      <div className="results__heading">
        <div>
          <span>
            {messages.results.projectLabel}: <strong>{report.projectName}</strong>
          </span>
          <h2 id="results-title">{messages.results.heading}</h2>
          <p>{messages.results.summary}</p>
        </div>
        <button className="button button--secondary" type="button" onClick={onReset}>
          <ArrowCounterClockwise size={17} weight="bold" aria-hidden="true" />
          {messages.results.newScan}
        </button>
      </div>
      <ScoreSummary report={report} coverageIncomplete={coverageIncomplete} />
      <ScanCoverage skips={report.skips} importFailures={importFailures} />
      <FindingsExplorer findings={report.findings} partial={coverageIncomplete} />
      <div className="utility-grid">
        <GitignorePanel suggestions={report.gitignoreSuggestions} stacks={report.stacks} />
        <ExportPanel onMarkdown={onExportMarkdown} onJson={onExportJson} />
      </div>
    </section>
  );
}
