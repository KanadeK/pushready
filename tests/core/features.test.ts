import { describe, expect, it } from 'vitest';
import {
  DEMO_EXPECTED_RESULT,
  DEMO_PROJECT_FILES,
  detectTechStacks,
  exportReportAsJson,
  exportReportAsMarkdown,
  existingGitignorePatternCoversCandidate,
  generateGitignoreSuggestions,
  parseExistingGitignorePatterns,
  scanDemoProject,
  scanProject,
} from '../../src/core';
import type { ScanFinding, TechStackDetection } from '../../src/core';
import { projectFile, repositoryFiles } from './helpers';

describe('technology-stack detection', () => {
  it('detects every supported stack from specified marker files', () => {
    const stacks = detectTechStacks([
      'package.json',
      'pyproject.toml',
      'go.mod',
      'Cargo.toml',
      'pom.xml',
      'project.godot',
      'ProjectSettings/ProjectVersion.txt',
      'src/App.csproj',
    ]);
    expect(stacks.map((stack) => stack.id)).toEqual([
      'node',
      'python',
      'go',
      'rust',
      'java',
      'godot',
      'unity',
      'dotnet',
    ]);
  });

  it('collects deterministic, deduplicated evidence', () => {
    const stacks = detectTechStacks(['tools/package.json', 'package.json', 'package.json']);
    expect(stacks).toEqual([
      { id: 'node', name: 'Node.js', evidence: ['package.json', 'tools/package.json'] },
    ]);
  });

  it('does not infer a stack from ordinary source extensions alone', () => {
    expect(detectTechStacks(['src/index.ts', 'src/main.py', 'src/lib.rs'])).toEqual([]);
  });
});

describe('.gitignore suggestions', () => {
  const goAndDotnet: readonly TechStackDetection[] = [
    { id: 'go', name: 'Go', evidence: ['go.mod'] },
    { id: 'dotnet', name: '.NET', evidence: ['App.csproj'] },
  ];

  it('deduplicates patterns and merges all suggestion sources', () => {
    const suggestions = generateGitignoreSuggestions('', goAndDotnet, []);
    expect(suggestions).toEqual(
      expect.arrayContaining([{ pattern: 'bin/', sources: ['Tech: .NET', 'Tech: Go'] }]),
    );
  });

  it('does not collapse case, root anchors, or directory-only semantics', () => {
    const existing = '# keep this comment\nBIN/\n/bin/\ncoverage.out\n';
    const suggestions = generateGitignoreSuggestions(existing, goAndDotnet, []);
    expect(suggestions.map((item) => item.pattern)).toContain('bin/');
    expect(suggestions.map((item) => item.pattern)).not.toContain('coverage.out');
    expect(existing).toBe('# keep this comment\nBIN/\n/bin/\ncoverage.out\n');
  });

  it('suppresses only an exact existing suggestion', () => {
    const suggestions = generateGitignoreSuggestions('bin/\n', goAndDotnet, []);
    expect(suggestions.map((item) => item.pattern)).not.toContain('bin/');
  });

  it('applies conservative directional coverage without reversing it', () => {
    expect(existingGitignorePatternCoversCandidate('.env', '/.env')).toBe(true);
    expect(existingGitignorePatternCoversCandidate('/.env', '.env')).toBe(false);
    expect(existingGitignorePatternCoversCandidate('bin', 'bin/')).toBe(true);
    expect(existingGitignorePatternCoversCandidate('bin/', 'bin')).toBe(false);
    expect(existingGitignorePatternCoversCandidate('/bin/', 'bin/')).toBe(false);
    expect(existingGitignorePatternCoversCandidate('BIN/', 'bin/')).toBe(false);
  });

  it('does not suggest a rooted environment path already covered by .env', async () => {
    const report = await scanProject(
      [
        projectFile('README.md', '# Test'),
        projectFile('LICENSE', 'MIT'),
        projectFile('.gitignore', '.env\n'),
        projectFile('.env', 'SAFE_NAME=value'),
      ],
      { scannedAt: '2026-01-01T00:00:00.000Z', now: () => 0 },
    );
    expect(report.gitignoreSuggestions.map((item) => item.pattern)).not.toContain('/.env');
  });

  it('adds Gradle output patterns while retaining Java suggestions', () => {
    const stacks = detectTechStacks(['build.gradle.kts']);
    const suggestions = generateGitignoreSuggestions('', stacks, []);
    expect(suggestions).toEqual(
      expect.arrayContaining([
        { pattern: '.gradle/', sources: ['Tech: Java'] },
        { pattern: 'build/', sources: ['Tech: Java'] },
        { pattern: 'target/', sources: ['Tech: Java'] },
        { pattern: '*.class', sources: ['Tech: Java'] },
      ]),
    );
  });

  it('preserves the exact meaningful lines when parsing existing content', () => {
    expect(parseExistingGitignorePatterns('# comment\nnode_modules/\n\n !keep.log \n')).toEqual([
      'node_modules/',
      ' !keep.log ',
    ]);
  });

  it('adds deduplicated rule-derived patterns with rule sources', async () => {
    const report = await scanProject(
      repositoryFiles(
        projectFile('.env', 'SAFE_NAME=value'),
        projectFile('runtime.log', 'safe'),
        projectFile('local.sqlite', '', 1),
      ),
      { scannedAt: '2026-01-01T00:00:00.000Z', now: () => 0 },
    );
    expect(report.gitignoreSuggestions).toEqual(
      expect.arrayContaining([
        { pattern: '/.env', sources: ['PR001'] },
        { pattern: '*.log', sources: ['PR008'] },
        { pattern: '*.sqlite', sources: ['PR007'] },
      ]),
    );
  });

  it('does not re-suggest a pattern already present in the scanned .gitignore', async () => {
    const report = await scanProject(
      [
        projectFile('README.md', '# Test'),
        projectFile('LICENSE', 'MIT'),
        projectFile('.gitignore', '*.log\n'),
        projectFile('runtime.log', 'safe'),
      ],
      { scannedAt: '2026-01-01T00:00:00.000Z', now: () => 0 },
    );
    expect(report.gitignoreSuggestions.map((item) => item.pattern)).not.toContain('*.log');
  });

  it('suggests only the system-file pattern for Thumbs.db', async () => {
    const report = await scanProject(repositoryFiles(projectFile('Thumbs.db', '', 1)), {
      scannedAt: '2026-01-01T00:00:00.000Z',
      now: () => 0,
    });
    expect(report.gitignoreSuggestions).toEqual(
      expect.arrayContaining([{ pattern: 'Thumbs.db', sources: ['PR008'] }]),
    );
    expect(report.gitignoreSuggestions.map((item) => item.pattern)).not.toContain('*.db');
  });
});

describe('stable report exporters', () => {
  it('exports a complete Markdown report grouped by severity', async () => {
    const report = await scanDemoProject();
    const markdown = exportReportAsMarkdown(report);
    expect(markdown).toContain('# PushReady report - pushready-demo');
    expect(markdown).toContain('**44/100 (Risky)**');
    expect(markdown).toContain('### Critical');
    expect(markdown).toContain('### Warning');
    expect(markdown).toContain('### Notice');
    expect(markdown).toContain('## Skipped files');
    expect(markdown).toContain('## Disclaimer');
    expect(markdown.endsWith('\n')).toBe(true);
  });

  it('exports parseable JSON with the stable v1 schema', async () => {
    const report = await scanDemoProject();
    const json = exportReportAsJson(report);
    const parsed = JSON.parse(json) as {
      schemaVersion: string;
      score: number;
      findings: unknown[];
    };
    expect(parsed).toMatchObject({ schemaVersion: '1.0', score: 44 });
    expect(parsed.findings).toHaveLength(6);
    expect(json.endsWith('\n')).toBe(true);
  });

  it('is stable for repeated export of the same report', async () => {
    const report = await scanDemoProject();
    expect(exportReportAsJson(report)).toBe(exportReportAsJson(report));
    expect(exportReportAsMarkdown(report)).toBe(exportReportAsMarkdown(report));
  });

  it('keeps full fake credentials out of both formats', async () => {
    const fake = ['gh', 'p_', 'INVALID000000000000000000000000000000000000'].join('');
    const report = await scanProject(
      repositoryFiles(projectFile('secret.ts', `const token = '${fake}'`)),
      { scannedAt: '2026-01-01T00:00:00.000Z', now: () => 0 },
    );
    expect(exportReportAsJson(report)).not.toContain(fake);
    expect(exportReportAsMarkdown(report)).not.toContain(fake);
  });

  it('redacts JSON-escaped PEM material in report state, JSON, and Markdown', async () => {
    const material = 'FAKEONLY_PRIVATE_MATERIAL_Aa19+/000000000000';
    const privateKey = `-----BEGIN ENCRYPTED PRIVATE KEY-----\\n${material}\\n-----END ENCRYPTED PRIVATE KEY-----`;
    const report = await scanProject(
      repositoryFiles(projectFile('server.pem', `{"private_key":"${privateKey}"}`)),
      { scannedAt: '2026-01-01T00:00:00.000Z', now: () => 0 },
    );

    expect(report.findings.map((finding) => finding.ruleId)).toEqual(
      expect.arrayContaining(['PR002', 'PR011']),
    );
    expect(JSON.stringify(report)).not.toContain(material);
    expect(exportReportAsJson(report)).not.toContain(material);
    expect(exportReportAsMarkdown(report)).not.toContain(material);
    expect(JSON.stringify(report)).toContain('[REDACTED PRIVATE KEY]');
  });

  it('defensively redacts a raw snippet supplied by an external report producer', async () => {
    const fake = ['gh', 'p_', 'INVALID000000000000000000000000000000000000'].join('');
    const base = await scanDemoProject();
    const finding: ScanFinding = {
      ...base.findings[0]!,
      snippet: `token=${fake}`,
    };
    const report = { ...base, findings: [finding] };
    expect(exportReportAsJson(report)).not.toContain(fake);
    expect(exportReportAsMarkdown(report)).toContain(['gh', 'p_', '********0000'].join(''));
  });
});

describe('built-in deterministic demo', () => {
  it('is fully in-memory and contains all required fixture categories', async () => {
    expect(DEMO_PROJECT_FILES.map((file) => file.path)).toEqual(
      expect.arrayContaining(['src/config.ts', 'src/index.ts', 'src/merge.ts', 'debug.log']),
    );
    expect(DEMO_PROJECT_FILES.some((file) => file.path.toLowerCase().startsWith('license'))).toBe(
      false,
    );
    await expect(
      Promise.all(DEMO_PROJECT_FILES.map((file) => file.readText())),
    ).resolves.toHaveLength(DEMO_PROJECT_FILES.length);
  });

  it('matches the exported fixed score, status, counts, and rule order', async () => {
    const report = await scanDemoProject();
    expect(report.score).toBe(DEMO_EXPECTED_RESULT.score);
    expect(report.status).toBe(DEMO_EXPECTED_RESULT.status);
    expect(report.findings).toHaveLength(DEMO_EXPECTED_RESULT.findingCount);
    expect(report.stats.findings).toEqual(DEMO_EXPECTED_RESULT.counts);
    expect(report.findings.map((finding) => finding.ruleId)).toEqual(DEMO_EXPECTED_RESULT.ruleIds);
  });

  it('uses fixed time metadata and detects Node.js', async () => {
    const report = await scanDemoProject();
    expect(report.metadata).toMatchObject({
      scannedAt: '2026-01-01T00:00:00.000Z',
      durationMs: 0,
      cancelled: false,
    });
    expect(report.stacks.map((stack) => stack.id)).toContain('node');
  });

  it('never exposes the complete invalid fixture token', async () => {
    const fake = ['gh', 'p_', 'INVALID000000000000000000000000000000000000'].join('');
    const report = await scanDemoProject();
    expect(JSON.stringify(report)).not.toContain(fake);
    const redacted = ['gh', 'p_', '********0000'].join('');
    expect(report.findings.some((finding) => finding.snippet?.includes(redacted))).toBe(true);
  });
});
