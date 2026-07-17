import type { ProjectFile, ScanOptions, ScanReport } from '../types';
import { scanProject } from '../core/scanner';

function demoFile(path: string, content: string): ProjectFile {
  return Object.freeze({
    path,
    size: new TextEncoder().encode(content).byteLength,
    readText: () => content,
  });
}

const invalidFakeToken = ['gh', 'p_', 'INVALID000000000000000000000000000000000000'].join('');

export const DEMO_PROJECT_FILES: readonly ProjectFile[] = Object.freeze([
  demoFile('.gitignore', 'node_modules/\n*.log\n'),
  demoFile(
    'README.md',
    '# PushReady demo\n\nThis built-in project is deliberately broken and never leaves your browser.\n',
  ),
  demoFile('package.json', '{"name":"pushready-demo","private":true}\n'),
  demoFile(
    'src/config.ts',
    `// Deliberately invalid fixture value.\nexport const apiKey = '${invalidFakeToken}'\n`,
  ),
  demoFile(
    'src/index.ts',
    "export function boot() {\n  console.log('demo boot')\n  // TODO: remove the demo trace\n}\n",
  ),
  demoFile(
    'src/merge.ts',
    "<<<<<<< HEAD\nexport const mode = 'local'\n=======\nexport const mode = 'public'\n>>>>>>> demo-branch\n",
  ),
  demoFile('debug.log', 'This is a harmless built-in demo log.\n'),
]);

export const DEMO_EXPECTED_RESULT = Object.freeze({
  score: 44,
  status: 'Risky' as const,
  findingCount: 6,
  counts: Object.freeze({ critical: 2, warning: 2, notice: 2, passed: 0, total: 6 }),
  ruleIds: Object.freeze(['PR002', 'PR003', 'PR004', 'PR008', 'PR004', 'PR009'] as const),
});

export function scanDemoProject(
  options: Pick<ScanOptions, 'signal' | 'onProgress'> = {},
): Promise<ScanReport> {
  return scanProject(DEMO_PROJECT_FILES, {
    ...options,
    projectName: 'pushready-demo',
    scannedAt: '2026-01-01T00:00:00.000Z',
    now: () => 0,
  });
}
