import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { ResultsSection } from '../../src/components/results';
import { I18nProvider } from '../../src/i18n';
import type { ScanReport } from '../../src/types';

function renderApp() {
  return render(
    <I18nProvider>
      <App />
    </I18nProvider>,
  );
}

async function runDemo() {
  await userEvent.click(screen.getByTestId('demo-button'));
  await screen.findByTestId('results');
}

const partialReport: ScanReport = {
  schemaVersion: '1.0',
  projectName: 'partial-project',
  findings: [],
  stats: {
    totalFiles: 2,
    processedFiles: 2,
    scannedFiles: 1,
    ignoredFiles: 0,
    skippedFiles: 1,
    failedFiles: 1,
    binaryFiles: 0,
    largeFiles: 0,
    durationMs: 12,
    findings: { critical: 0, warning: 0, notice: 0, passed: 0, total: 0 },
  },
  score: 100,
  status: 'Ready',
  metadata: {
    pushReadyVersion: '0.1.0',
    ruleSetVersion: '1.0.0',
    scannedAt: '2026-01-01T00:00:00.000Z',
    durationMs: 12,
    cancelled: false,
    limits: {
      maxFiles: 5000,
      maxTextBytes: 2 * 1024 * 1024,
      largeFileBytes: 5 * 1024 * 1024,
      veryLargeFileBytes: 20 * 1024 * 1024,
    },
  },
  skips: [
    {
      path: 'data/unreadable.txt',
      reason: 'read-error',
      detail: 'Permission denied by the browser.',
    },
  ],
  stacks: [],
  gitignoreSuggestions: [],
};

describe('PushReady product UI', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn(() => 'blob:pushready-test'),
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('loads the local folder scanner and privacy statement', () => {
    renderApp();
    expect(screen.getByTestId('app-root')).toBeInTheDocument();
    expect(screen.getByTestId('folder-input')).toHaveAttribute('webkitdirectory');
    expect(screen.getByText(/Every check runs locally/i)).toBeInTheDocument();
    expect(screen.getByTestId('demo-button')).toBeEnabled();
  });

  it('renders the deterministic demo score and statistics', async () => {
    renderApp();
    await runDemo();

    expect(screen.getByTestId('score-value')).toHaveTextContent('44');
    expect(screen.getByTestId('status-value')).toHaveTextContent('Risky');
    expect(screen.getByTestId('scanned-count')).toHaveTextContent('7');
    expect(screen.getByTestId('critical-count')).toHaveTextContent('2');
    expect(screen.getByTestId('warning-count')).toHaveTextContent('2');
    expect(screen.getByTestId('notice-count')).toHaveTextContent('2');
  });

  it('shows partial scan evidence and does not present a clean full-project result', () => {
    render(
      <I18nProvider>
        <ResultsSection
          report={partialReport}
          onReset={vi.fn()}
          onExportMarkdown={vi.fn()}
          onExportJson={vi.fn()}
        />
      </I18nProvider>,
    );

    const coverage = screen.getByTestId('scan-coverage');
    expect(coverage).toHaveTextContent('Scan coverage is incomplete');
    expect(coverage).toHaveTextContent('Not fully scanned: 1');
    expect(coverage).toHaveTextContent('Read error');
    expect(coverage).toHaveTextContent('data/unreadable.txt');
    expect(coverage).toHaveTextContent('Permission denied by the browser.');
    expect(
      screen.getByText('This score reflects only files that could be checked.'),
    ).toBeInTheDocument();
    expect(screen.getByText('No findings in the files that were scanned')).toBeInTheDocument();
    expect(screen.queryByText('No findings in the scanned files')).not.toBeInTheDocument();
  });

  it('filters findings by severity and path', async () => {
    const { container } = renderApp();
    await runDemo();

    const severityGroup = screen.getByTestId('severity-filter');
    await userEvent.click(within(severityGroup).getByRole('button', { name: /Critical 2/i }));
    expect(container.querySelectorAll('.finding-card')).toHaveLength(2);

    await userEvent.click(within(severityGroup).getByRole('button', { name: /All severities 6/i }));
    await userEvent.type(screen.getByTestId('path-search'), 'src/config');
    expect(container.querySelectorAll('.finding-card')).toHaveLength(1);
    expect(screen.getByText('src/config.ts')).toBeInTheDocument();
  });

  it('expands a finding into redacted detail and remediation content', async () => {
    renderApp();
    await runDemo();

    await userEvent.click(screen.getAllByRole('button', { name: 'Show finding details' })[0]!);
    expect(screen.getByText('Why this matters')).toBeInTheDocument();
    expect(screen.getByText('How to fix it')).toBeInTheDocument();
    expect(screen.getByText('Redacted snippet')).toBeInTheDocument();
  });

  it('persists only explicit locale and theme preferences', async () => {
    renderApp();

    await userEvent.click(screen.getByTestId('locale-toggle'));
    expect(
      screen.getByRole('heading', { name: '在 push 之前，先给项目做一次体检。' }),
    ).toBeInTheDocument();
    expect(window.localStorage.getItem('pushready.locale')).toBe('zh-CN');

    await userEvent.click(screen.getByTestId('theme-toggle'));
    await waitFor(() => expect(document.documentElement).toHaveAttribute('data-theme', 'light'));
    expect(window.localStorage.getItem('pushready.theme')).toBe('light');
    expect(Object.keys(window.localStorage).sort()).toEqual([
      'pushready.locale',
      'pushready.theme',
    ]);
  });

  it('traps focus inside the privacy dialog, closes on Escape, and restores focus', async () => {
    renderApp();
    const opener = screen.getByRole('button', { name: 'Privacy' });
    await userEvent.click(opener);
    expect(screen.getByRole('dialog', { name: 'Your code stays local' })).toBeInTheDocument();
    const close = screen.getByRole('button', { name: 'Close' });
    const understood = screen.getByRole('button', { name: 'Understood' });
    expect(close).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(understood).toHaveFocus();
    await userEvent.tab();
    expect(close).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it('shows copy and download failures as visible live feedback', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('Clipboard blocked')) },
    });
    renderApp();
    await runDemo();

    await userEvent.click(screen.getAllByRole('button', { name: 'Copy file path' })[0]!);
    await userEvent.click(screen.getByRole('button', { name: 'Copy suggestions' }));
    expect(screen.getAllByText(/Copying was blocked by the browser/)).toHaveLength(2);

    vi.mocked(URL.createObjectURL).mockImplementation(() => {
      throw new Error('Download blocked');
    });
    await userEvent.click(screen.getByTestId('export-markdown'));
    expect(
      screen.getByText('The browser could not create this report download. Try again.'),
    ).toBeVisible();
  });

  it('formats Chinese line numbers and localizes technology suggestion sources', async () => {
    renderApp();
    await runDemo();
    await userEvent.click(screen.getByTestId('locale-toggle'));

    expect(screen.getAllByText('第 2 行').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/技术栈: Node\.js/).length).toBeGreaterThan(0);
  });

  it('downloads reports with predictable Markdown and JSON filenames', async () => {
    const downloads: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click(
      this: HTMLAnchorElement,
    ) {
      downloads.push(this.download);
    });
    renderApp();
    await runDemo();

    await userEvent.click(screen.getByTestId('export-markdown'));
    await userEvent.click(screen.getByTestId('export-json'));

    expect(downloads).toEqual(['pushready-report.md', 'pushready-report.json']);
  });
});
