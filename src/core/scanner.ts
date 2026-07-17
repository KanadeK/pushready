import type {
  FindingCounts,
  ProjectFile,
  ScanFinding,
  ScanOptions,
  ScanProgress,
  ScanReport,
  ScanSkip,
} from '../types';
import { isLikelyBinaryContent, isLikelyBinaryPath } from './binary';
import {
  DEFAULT_SCAN_LIMITS,
  PUSHREADY_VERSION,
  REPORT_SCHEMA_VERSION,
  RULE_SET_VERSION,
} from './constants';
import { generateGitignoreSuggestions } from './gitignore';
import { comparePaths, isIgnoredPath, isRootPath, normalizePath } from './paths';
import { redactSensitiveText } from './redaction';
import {
  analyzeContentRules,
  analyzePathRules,
  analyzeRepositoryRules,
  finalizeFindings,
} from './rules';
import { calculateScore, getReadinessStatus } from './scoring';
import { detectTechStacks } from './tech-stack';

interface NormalizedProjectFile {
  readonly source: ProjectFile;
  readonly path: string;
  readonly size: number;
  readonly ignored: boolean;
  readonly selected: boolean;
}

export async function scanProject(
  files: readonly ProjectFile[],
  options: ScanOptions = {},
): Promise<ScanReport> {
  const now = options.now ?? Date.now;
  const rawStart = now();
  const startTime = Number.isFinite(rawStart) ? rawStart : Date.now();
  const scannedAt = redactSensitiveText(options.scannedAt ?? new Date(startTime).toISOString());
  const normalizedFiles = prepareFiles(files);
  const metadataPaths = normalizedFiles.filter((file) => !file.ignored).map((file) => file.path);
  const repositoryFindings = analyzeRepositoryRules(metadataPaths);
  const stacks = detectTechStacks(metadataPaths);
  const skips: ScanSkip[] = [];
  const drafts = [...repositoryFindings];

  let processedFiles = 0;
  let scannedFiles = 0;
  let ignoredFiles = 0;
  let skippedFiles = 0;
  let failedFiles = 0;
  let binaryFiles = 0;
  let largeFiles = 0;
  let completedFiles = 0;
  let cancelled = options.signal?.aborted ?? false;
  let existingGitignore: string | undefined;

  emitProgress(options, {
    phase: cancelled ? 'cancelled' : 'preparing',
    completedFiles: 0,
    totalFiles: normalizedFiles.length,
    percentage: 0,
  });

  for (const file of normalizedFiles) {
    if (options.signal?.aborted) {
      cancelled = true;
      break;
    }

    if (file.ignored) {
      ignoredFiles += 1;
      skips.push(makeSkip(file.path, 'ignored', 'The path is inside a default ignored directory.'));
      completedFiles += 1;
      emitScanningProgress(options, completedFiles, normalizedFiles.length, file.path);
      continue;
    }

    if (!file.selected) {
      skippedFiles += 1;
      skips.push(
        makeSkip(
          file.path,
          'file-limit',
          `The ${DEFAULT_SCAN_LIMITS.maxFiles}-file processing limit was reached.`,
        ),
      );
      completedFiles += 1;
      emitScanningProgress(options, completedFiles, normalizedFiles.length, file.path);
      continue;
    }

    processedFiles += 1;
    drafts.push(...analyzePathRules(file.path, file.size));
    if (file.size > DEFAULT_SCAN_LIMITS.largeFileBytes) largeFiles += 1;

    if (isLikelyBinaryPath(file.path)) {
      binaryFiles += 1;
      skippedFiles += 1;
      skips.push(makeSkip(file.path, 'binary', 'A common binary file type was not read.'));
      completedFiles += 1;
      emitScanningProgress(options, completedFiles, normalizedFiles.length, file.path);
      continue;
    }

    if (file.size > DEFAULT_SCAN_LIMITS.maxTextBytes) {
      skippedFiles += 1;
      skips.push(
        makeSkip(
          file.path,
          'too-large-to-read',
          `Text files larger than ${DEFAULT_SCAN_LIMITS.maxTextBytes} bytes are not read.`,
        ),
      );
      completedFiles += 1;
      emitScanningProgress(options, completedFiles, normalizedFiles.length, file.path);
      continue;
    }

    let content: string;
    try {
      const readResult = await file.source.readText();
      if (typeof readResult !== 'string')
        throw new TypeError('The file reader did not return text.');
      content = readResult;
    } catch (error: unknown) {
      failedFiles += 1;
      skippedFiles += 1;
      const message = error instanceof Error ? error.message : 'Unknown file read error.';
      skips.push(makeSkip(file.path, 'read-error', message));
      completedFiles += 1;
      emitScanningProgress(options, completedFiles, normalizedFiles.length, file.path);
      continue;
    }

    if (options.signal?.aborted) {
      cancelled = true;
      skippedFiles += 1;
      skips.push(makeSkip(file.path, 'cancelled', 'The scan was cancelled after this read.'));
      break;
    }

    if (utf8ByteLength(content) > DEFAULT_SCAN_LIMITS.maxTextBytes) {
      skippedFiles += 1;
      skips.push(
        makeSkip(
          file.path,
          'too-large-to-read',
          'The reader returned more text than the per-file analysis limit.',
        ),
      );
      completedFiles += 1;
      emitScanningProgress(options, completedFiles, normalizedFiles.length, file.path);
      continue;
    }

    if (isLikelyBinaryContent(content)) {
      binaryFiles += 1;
      skippedFiles += 1;
      skips.push(
        makeSkip(file.path, 'binary', 'Binary control bytes were detected in the content.'),
      );
      completedFiles += 1;
      emitScanningProgress(options, completedFiles, normalizedFiles.length, file.path);
      continue;
    }

    scannedFiles += 1;
    drafts.push(...analyzeContentRules(file.path, content));
    if (isRootPath(file.path) && file.path.toLowerCase() === '.gitignore') {
      existingGitignore = content;
    }

    completedFiles += 1;
    emitScanningProgress(options, completedFiles, normalizedFiles.length, file.path);
  }

  if (options.signal?.aborted) cancelled = true;
  emitProgress(options, {
    phase: cancelled ? 'cancelled' : 'finalizing',
    completedFiles,
    totalFiles: normalizedFiles.length,
    percentage: percentage(completedFiles, normalizedFiles.length),
  });

  const findings = finalizeFindings(drafts);
  const counts = countFindings(findings);
  const score = calculateScore(findings);
  const rawEnd = now();
  const endTime = Number.isFinite(rawEnd) ? rawEnd : startTime;
  const durationMs = Math.max(0, Math.round(endTime - startTime));
  const gitignoreSuggestions = generateGitignoreSuggestions(existingGitignore, stacks, findings);

  const report: ScanReport = {
    schemaVersion: REPORT_SCHEMA_VERSION,
    projectName: redactSensitiveText(options.projectName ?? 'Local project'),
    findings,
    stats: {
      totalFiles: normalizedFiles.length,
      processedFiles,
      scannedFiles,
      ignoredFiles,
      skippedFiles,
      failedFiles,
      binaryFiles,
      largeFiles,
      durationMs,
      findings: counts,
    },
    score,
    status: getReadinessStatus(score),
    metadata: {
      pushReadyVersion: PUSHREADY_VERSION,
      ruleSetVersion: RULE_SET_VERSION,
      scannedAt,
      durationMs,
      cancelled,
      limits: DEFAULT_SCAN_LIMITS,
    },
    skips,
    stacks,
    gitignoreSuggestions,
  };

  if (!cancelled) {
    emitProgress(options, {
      phase: 'complete',
      completedFiles: normalizedFiles.length,
      totalFiles: normalizedFiles.length,
      percentage: 100,
    });
  }

  return report;
}

function prepareFiles(files: readonly ProjectFile[]): NormalizedProjectFile[] {
  const prepared = files
    .map((source) => ({
      source,
      path: normalizePath(source.path),
      size: Number.isFinite(source.size) ? Math.max(0, source.size) : 0,
    }))
    .sort((left, right) => {
      const pathDifference = comparePaths(left.path, right.path);
      if (pathDifference !== 0) return pathDifference;
      return left.size - right.size;
    });

  let eligibleFiles = 0;
  return prepared.map((file) => {
    const ignored = isIgnoredPath(file.path);
    const selected = !ignored && eligibleFiles < DEFAULT_SCAN_LIMITS.maxFiles;
    if (!ignored) eligibleFiles += 1;
    return { ...file, ignored, selected };
  });
}

function countFindings(findings: readonly ScanFinding[]): FindingCounts {
  let critical = 0;
  let warning = 0;
  let notice = 0;
  let passed = 0;
  for (const finding of findings) {
    if (finding.severity === 'critical') critical += 1;
    else if (finding.severity === 'warning') warning += 1;
    else if (finding.severity === 'notice') notice += 1;
    else passed += 1;
  }
  return { critical, warning, notice, passed, total: findings.length };
}

function makeSkip(path: string, reason: ScanSkip['reason'], detail: string): ScanSkip {
  return {
    path: redactSensitiveText(path),
    reason,
    detail: redactSensitiveText(detail),
  };
}

function emitScanningProgress(
  options: ScanOptions,
  completedFiles: number,
  totalFiles: number,
  currentPath: string,
): void {
  emitProgress(options, {
    phase: 'scanning',
    completedFiles,
    totalFiles,
    percentage: percentage(completedFiles, totalFiles),
    currentPath: redactSensitiveText(currentPath),
  });
}

function emitProgress(options: ScanOptions, progress: ScanProgress): void {
  try {
    options.onProgress?.(progress);
  } catch {
    // Consumer progress rendering must not be able to interrupt local analysis.
  }
}

function percentage(completed: number, total: number): number {
  if (total === 0) return 100;
  return Math.max(0, Math.min(100, Math.round((completed / total) * 100)));
}

function utf8ByteLength(content: string): number {
  return new TextEncoder().encode(content).byteLength;
}
