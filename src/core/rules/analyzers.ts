import type { RuleId, ScanFinding, Severity } from '../../types';
import { LARGE_FILE_BYTES, VERY_LARGE_FILE_BYTES } from '../constants';
import {
  getBaseName,
  getExtension,
  isRootPath,
  isTestOrExamplePath,
  normalizePath,
} from '../paths';
import {
  containsPotentialSecret,
  containsPrivateKeyHeader,
  makeSafeSnippet,
  redactSensitiveText,
} from '../redaction';
import { getRuleMetadata } from './metadata';

export type FindingDraft = Omit<ScanFinding, 'id'>;

const forbiddenEnvironmentFiles: ReadonlySet<string> = new Set([
  '.env',
  '.env.local',
  '.env.development',
  '.env.production',
  '.env.test',
]);

const databaseExtensions: ReadonlySet<string> = new Set([
  '.sqlite',
  '.sqlite3',
  '.db',
  '.mdb',
  '.accdb',
]);

const archiveAndExecutableExtensions: ReadonlySet<string> = new Set([
  '.zip',
  '.rar',
  '.7z',
  '.exe',
  '.dll',
  '.dmg',
  '.pkg',
]);

const debugSourceExtensions: ReadonlySet<string> = new Set([
  '.c',
  '.cc',
  '.cpp',
  '.cs',
  '.go',
  '.h',
  '.hpp',
  '.java',
  '.js',
  '.jsx',
  '.kt',
  '.kts',
  '.lua',
  '.mjs',
  '.php',
  '.ps1',
  '.py',
  '.rb',
  '.rs',
  '.scala',
  '.sh',
  '.svelte',
  '.swift',
  '.ts',
  '.tsx',
  '.vue',
]);

const productionDirectories: ReadonlySet<string> = new Set([
  'assets',
  'out',
  'production',
  'public',
  'release',
  'static',
  'www',
]);

export function createFinding(
  ruleId: RuleId,
  severity: Severity,
  path: string,
  details: { readonly line?: number; readonly snippet?: string } = {},
): FindingDraft {
  const metadata = getRuleMetadata(ruleId);
  return {
    ruleId,
    severity,
    path: redactSensitiveText(normalizePath(path)),
    ...(details.line === undefined ? {} : { line: details.line }),
    ...(details.snippet === undefined ? {} : { snippet: makeSafeSnippet(details.snippet) }),
    title: metadata.title,
    titleKey: metadata.titleKey,
    explanation: metadata.explanation,
    explanationKey: metadata.explanationKey,
    remediation: metadata.remediation,
    remediationKey: metadata.remediationKey,
  };
}

export function analyzePathRules(path: string, size: number): FindingDraft[] {
  const findings: FindingDraft[] = [];
  const normalized = normalizePath(path);
  const lowerBaseName = getBaseName(normalized).toLowerCase();
  const extension = getExtension(normalized);

  if (forbiddenEnvironmentFiles.has(lowerBaseName)) {
    findings.push(createFinding('PR001', 'critical', normalized));
  }

  if (size > LARGE_FILE_BYTES) {
    const sizeMiB = size / (1024 * 1024);
    const label = size > VERY_LARGE_FILE_BYTES ? 'Very large file' : 'Large file';
    findings.push(
      createFinding('PR005', 'warning', normalized, {
        snippet: `${label}: ${sizeMiB.toFixed(1)} MiB`,
      }),
    );
  }

  if (extension === '.map' && isPublishedSourceMapPath(normalized)) {
    findings.push(createFinding('PR006', 'warning', normalized));
  }

  if (databaseExtensions.has(extension) && lowerBaseName !== 'thumbs.db') {
    findings.push(createFinding('PR007', 'warning', normalized));
  }

  const temporarySeverity = getTemporaryFileSeverity(lowerBaseName, extension);
  if (temporarySeverity) {
    findings.push(createFinding('PR008', temporarySeverity, normalized));
  }

  if (archiveAndExecutableExtensions.has(extension)) {
    findings.push(createFinding('PR010', 'notice', normalized));
  }

  if (isDangerousCredentialPath(normalized)) {
    findings.push(createFinding('PR011', 'critical', normalized));
  }

  return findings;
}

export function analyzeContentRules(path: string, content: string): FindingDraft[] {
  const findings: FindingDraft[] = [];
  const normalized = normalizePath(path);
  const lines = content.split(/\r?\n/);

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    if (containsPotentialSecret(line)) {
      findings.push(
        createFinding('PR002', 'critical', normalized, {
          line: index + 1,
          snippet: line,
        }),
      );
    }
  }

  findings.push(...findMergeConflicts(normalized, lines));

  if (isDebugSourcePath(normalized)) {
    findings.push(...findDebugMarkers(normalized, lines));
  }

  if (!isDangerousCredentialPath(normalized)) {
    const privateKeyLine = lines.findIndex(containsPrivateKeyHeader);
    if (privateKeyLine !== -1) {
      findings.push(
        createFinding('PR011', 'critical', normalized, {
          line: privateKeyLine + 1,
          snippet: lines[privateKeyLine],
        }),
      );
    }
  }

  return findings;
}

export function analyzeRepositoryRules(paths: readonly string[]): FindingDraft[] {
  const rootFiles = new Set(
    paths.filter(isRootPath).map((path) => getBaseName(path).toLowerCase()),
  );
  const findings: FindingDraft[] = [];

  if (!rootFiles.has('readme.md')) {
    findings.push(createFinding('PR009', 'warning', 'README.md'));
  }
  if (!rootFiles.has('license') && !rootFiles.has('license.md')) {
    findings.push(createFinding('PR009', 'notice', 'LICENSE'));
  }
  if (!rootFiles.has('.gitignore')) {
    findings.push(createFinding('PR009', 'warning', '.gitignore'));
  }

  return findings;
}

function findMergeConflicts(path: string, lines: readonly string[]): FindingDraft[] {
  const findings: FindingDraft[] = [];
  let startLine: number | undefined;
  let sawSeparator = false;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    if (/^<{7}(?:\s|$)/.test(line)) {
      startLine = index + 1;
      sawSeparator = false;
      continue;
    }
    if (startLine !== undefined && /^={7}(?:\s|$)/.test(line)) {
      sawSeparator = true;
      continue;
    }
    if (startLine !== undefined && sawSeparator && /^>{7}(?:\s|$)/.test(line)) {
      findings.push(
        createFinding('PR003', 'critical', path, {
          line: startLine,
          snippet: lines[startLine - 1],
        }),
      );
      startLine = undefined;
      sawSeparator = false;
    }
  }

  return findings;
}

function findDebugMarkers(path: string, lines: readonly string[]): FindingDraft[] {
  const findings: FindingDraft[] = [];
  const extension = getExtension(path);

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    const details = { line: index + 1, snippet: line };

    if (/\bconsole\s*\.\s*log\s*\(/.test(line)) {
      findings.push(createFinding('PR004', 'warning', path, details));
    }
    if (/\bdebugger\s*;/.test(line)) {
      findings.push(createFinding('PR004', 'warning', path, details));
    }
    if ((extension === '.py' || extension === '.rb') && /\bprint\s*\(/.test(line)) {
      findings.push(createFinding('PR004', 'warning', path, details));
    }
    if (/\b(?:TODO|FIXME)\b/.test(line)) {
      findings.push(createFinding('PR004', 'notice', path, details));
    }
  }

  return findings;
}

function isDebugSourcePath(path: string): boolean {
  return debugSourceExtensions.has(getExtension(path)) && !isTestOrExamplePath(path);
}

function isPublishedSourceMapPath(path: string): boolean {
  if (isRootPath(path)) return true;
  const directorySegments = normalizePath(path).toLowerCase().split('/').slice(0, -1);
  return directorySegments.some((segment) => productionDirectories.has(segment));
}

function getTemporaryFileSeverity(
  lowerBaseName: string,
  extension: string,
): 'warning' | 'notice' | undefined {
  if (extension === '.log' || extension === '.bak') return 'warning';
  if (
    extension === '.tmp' ||
    extension === '.temp' ||
    lowerBaseName === '.ds_store' ||
    lowerBaseName === 'thumbs.db'
  ) {
    return 'notice';
  }
  return undefined;
}

export function isDangerousCredentialPath(path: string): boolean {
  const lowerBaseName = getBaseName(path).toLowerCase();
  const extension = getExtension(path);

  if (
    ['service-account.json', 'credentials.json', 'id_rsa', 'id_ed25519'].includes(lowerBaseName)
  ) {
    return true;
  }
  if (extension === '.p12' || extension === '.pfx') return true;
  if (extension !== '.pem') return false;

  return /(?:^|[._-])(?:private|privatekey|secrets?|credentials?|id_rsa|id_ed25519)(?:[._-]|$)/.test(
    lowerBaseName,
  );
}

const severityOrder: Readonly<Record<Severity, number>> = {
  critical: 0,
  warning: 1,
  notice: 2,
  passed: 3,
};

export function finalizeFindings(drafts: readonly FindingDraft[]): ScanFinding[] {
  const sorted = [...drafts].sort((left, right) => {
    const severityDifference = severityOrder[left.severity] - severityOrder[right.severity];
    if (severityDifference !== 0) return severityDifference;
    if (left.ruleId !== right.ruleId) return left.ruleId < right.ruleId ? -1 : 1;
    if (left.path !== right.path) return left.path < right.path ? -1 : 1;
    const lineDifference = (left.line ?? 0) - (right.line ?? 0);
    if (lineDifference !== 0) return lineDifference;
    const leftSnippet = left.snippet ?? '';
    const rightSnippet = right.snippet ?? '';
    return leftSnippet < rightSnippet ? -1 : leftSnippet > rightSnippet ? 1 : 0;
  });

  return sorted.map((finding, index) => ({
    ...finding,
    id: `${finding.ruleId}-${String(index + 1).padStart(4, '0')}`,
  }));
}
