import { describe, expect, it, vi } from 'vitest';
import {
  exportReportAsJson,
  LARGE_FILE_BYTES,
  MAX_FILES,
  MAX_TEXT_BYTES,
  scanProject,
} from '../../src/core';
import { projectFile, repositoryFiles } from './helpers';

const fixedOptions = {
  projectName: 'test-project',
  scannedAt: '2026-01-01T00:00:00.000Z',
  now: () => 10,
} as const;

describe('scanProject orchestration', () => {
  it('continues after an individual read failure', async () => {
    const report = await scanProject(
      repositoryFiles(
        {
          path: 'broken.txt',
          size: 4,
          readText: () => {
            throw new Error('permission denied');
          },
        },
        projectFile('src/index.ts', 'export const ready = true'),
      ),
      fixedOptions,
    );

    expect(report.stats).toMatchObject({ failedFiles: 1, scannedFiles: 4 });
    expect(report.skips).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: 'broken.txt', reason: 'read-error' }),
      ]),
    );
  });

  it('does not call readText above the 2 MiB text limit', async () => {
    const readText = vi.fn(() => 'not read');
    const report = await scanProject(
      repositoryFiles({ path: 'large.txt', size: MAX_TEXT_BYTES + 1, readText }),
      fixedOptions,
    );

    expect(readText).not.toHaveBeenCalled();
    expect(report.skips).toEqual(
      expect.arrayContaining([expect.objectContaining({ reason: 'too-large-to-read' })]),
    );
  });

  it('records a >5 MiB binary as a large-file candidate without reading it', async () => {
    const readText = vi.fn(() => '');
    const report = await scanProject(
      repositoryFiles({ path: 'assets/image.png', size: LARGE_FILE_BYTES + 1, readText }),
      fixedOptions,
    );

    expect(readText).not.toHaveBeenCalled();
    expect(report.findings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ ruleId: 'PR005', path: 'assets/image.png' }),
      ]),
    );
    expect(report.stats).toMatchObject({ binaryFiles: 1, largeFiles: 1 });
  });

  it('detects binary content after a nominally text reader returns it', async () => {
    const report = await scanProject(
      repositoryFiles(projectFile('unknown.data', 'abc\0def')),
      fixedOptions,
    );
    expect(report.stats.binaryFiles).toBe(1);
    expect(report.skips).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: 'unknown.data', reason: 'binary' })]),
    );
  });

  it('counts ignored files separately and scans allowed VS Code files', async () => {
    const ignoredRead = vi.fn(() => 'console.log("ignored")');
    const allowedRead = vi.fn(() => '{}');
    const report = await scanProject(
      repositoryFiles(
        { path: 'node_modules/pkg/index.js', size: 22, readText: ignoredRead },
        { path: '.vscode/settings.json', size: 2, readText: allowedRead },
      ),
      fixedOptions,
    );

    expect(ignoredRead).not.toHaveBeenCalled();
    expect(allowedRead).toHaveBeenCalledOnce();
    expect(report.stats.ignoredFiles).toBe(1);
    expect(report.stats.skippedFiles).toBe(0);
  });

  it('enforces a deterministic maximum of 5000 eligible files', async () => {
    const readers = Array.from({ length: MAX_FILES + 1 }, () => vi.fn(() => 'safe'));
    const files = readers.map((readText, index) => ({
      path: `file-${String(index).padStart(5, '0')}.txt`,
      size: 4,
      readText,
    }));
    const report = await scanProject(files, fixedOptions);

    expect(report.stats.processedFiles).toBe(MAX_FILES);
    expect(report.stats.skippedFiles).toBe(1);
    expect(report.skips.at(-1)).toMatchObject({ reason: 'file-limit' });
    expect(readers[MAX_FILES]).not.toHaveBeenCalled();
  });

  it('uses all non-ignored path metadata for essentials and stack detection at the limit', async () => {
    const filler = Array.from({ length: MAX_FILES }, (_, index) =>
      projectFile(`00000-${String(index).padStart(5, '0')}.txt`, 'safe'),
    );
    const report = await scanProject(
      [
        ...filler,
        projectFile('.gitignore', ''),
        projectFile('LICENSE', 'MIT'),
        projectFile('README.md', '# Present after the content budget'),
        projectFile('package.json', '{"name":"metadata-only-node"}'),
      ],
      fixedOptions,
    );

    expect(report.stats.processedFiles).toBe(MAX_FILES);
    expect(report.skips.filter((skip) => skip.reason === 'file-limit')).toHaveLength(4);
    expect(report.findings.filter((finding) => finding.ruleId === 'PR009')).toEqual([]);
    expect(report.stacks.map((stack) => stack.id)).toContain('node');
  });

  it('reports progress from preparation through completion', async () => {
    const phases: string[] = [];
    const percentages: number[] = [];
    await scanProject(repositoryFiles(projectFile('src/index.ts', 'safe')), {
      ...fixedOptions,
      onProgress: (progress) => {
        phases.push(progress.phase);
        percentages.push(progress.percentage);
      },
    });

    expect(phases[0]).toBe('preparing');
    expect(phases).toContain('scanning');
    expect(phases.at(-2)).toBe('finalizing');
    expect(phases.at(-1)).toBe('complete');
    expect(percentages.at(-1)).toBe(100);
  });

  it('contains progress callback failures without failing the scan', async () => {
    await expect(
      scanProject(repositoryFiles(), {
        ...fixedOptions,
        onProgress: () => {
          throw new Error('render failed');
        },
      }),
    ).resolves.toMatchObject({ metadata: { cancelled: false } });
  });

  it('returns a marked partial report when cancelled', async () => {
    const controller = new AbortController();
    const first = {
      path: 'a.txt',
      size: 4,
      readText: () => {
        controller.abort();
        return 'safe';
      },
    };
    const secondRead = vi.fn(() => 'safe');
    const report = await scanProject([first, { path: 'b.txt', size: 4, readText: secondRead }], {
      ...fixedOptions,
      signal: controller.signal,
    });

    expect(report.metadata.cancelled).toBe(true);
    expect(report.skips).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: 'a.txt', reason: 'cancelled' })]),
    );
    expect(secondRead).not.toHaveBeenCalled();
  });

  it('is deterministic across input order when time is injected', async () => {
    const files = repositoryFiles(
      projectFile('z.ts', '// TODO'),
      projectFile('a.ts', 'console.log("debug")'),
    );
    const first = await scanProject(files, fixedOptions);
    const second = await scanProject([...files].reverse(), fixedOptions);
    expect(exportReportAsJson(first)).toBe(exportReportAsJson(second));
  });

  it('redacts a secret before it reaches report findings', async () => {
    const fake = ['gh', 'p_', 'INVALID000000000000000000000000000000000000'].join('');
    const report = await scanProject(
      repositoryFiles(projectFile('src/config.ts', `const token = '${fake}'`)),
      fixedOptions,
    );
    const serialized = JSON.stringify(report);
    expect(serialized).not.toContain(fake);
    expect(serialized).toContain(['gh', 'p_', '********0000'].join(''));
  });

  it('records stable metadata and duration', async () => {
    const ticks = [100, 137];
    const report = await scanProject(repositoryFiles(), {
      projectName: 'metadata-test',
      scannedAt: '2026-07-15T00:00:00.000Z',
      now: () => ticks.shift() ?? 137,
    });
    expect(report).toMatchObject({
      schemaVersion: '1.0',
      projectName: 'metadata-test',
      metadata: {
        pushReadyVersion: '0.1.0',
        scannedAt: '2026-07-15T00:00:00.000Z',
        durationMs: 37,
      },
      stats: { durationMs: 37 },
    });
  });
});
