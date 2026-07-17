import type { GitignoreSuggestion, ScanFinding, TechStackDetection, TechStackId } from '../types';
import { getBaseName, getExtension, normalizePath } from './paths';
import { redactSensitiveText } from './redaction';

const stackPatterns: Readonly<Record<TechStackId, readonly string[]>> = Object.freeze({
  node: ['node_modules/', 'dist/', '.env'],
  python: ['__pycache__/', '*.py[cod]', '.venv/'],
  go: ['bin/', 'coverage.out'],
  rust: ['target/'],
  java: ['target/', '*.class'],
  godot: ['.godot/'],
  unity: ['Library/', 'Temp/', 'Obj/', 'Logs/', 'UserSettings/'],
  dotnet: ['bin/', 'obj/', '*.user'],
});

interface SuggestionAccumulator {
  readonly pattern: string;
  readonly sources: Set<string>;
}

export function generateGitignoreSuggestions(
  existingContent: string | undefined,
  stacks: readonly TechStackDetection[],
  findings: readonly ScanFinding[],
): GitignoreSuggestion[] {
  const existingPatterns = parseExistingPatterns(existingContent ?? '');
  const candidates = new Map<string, SuggestionAccumulator>();

  for (const stack of stacks) {
    for (const pattern of patternsForStack(stack)) {
      addCandidate(candidates, pattern, `Tech: ${stack.name}`);
    }
  }

  for (const finding of findings) {
    for (const pattern of patternsForFinding(finding)) {
      addCandidate(candidates, pattern, finding.ruleId);
    }
  }

  const existingPatternList = [...existingPatterns];
  return [...candidates.values()]
    .filter(
      ({ pattern }) =>
        !existingPatternList.some((existing) =>
          existingGitignorePatternCoversCandidate(existing, pattern),
        ),
    )
    .map(({ pattern, sources }) => ({
      pattern,
      sources: [...sources].sort(compareText),
    }))
    .sort((left, right) => compareText(left.pattern, right.pattern));
}

export function parseExistingGitignorePatterns(content: string): string[] {
  return content.split(/\r?\n/).filter((line) => line !== '' && !line.startsWith('#'));
}

function parseExistingPatterns(content: string): Set<string> {
  return new Set(parseExistingGitignorePatterns(content));
}

function addCandidate(
  candidates: Map<string, SuggestionAccumulator>,
  rawPattern: string,
  source: string,
): void {
  const pattern = redactSensitiveText(rawPattern);
  if (!pattern) return;
  const key = pattern;
  const existing = candidates.get(key);
  if (existing) {
    existing.sources.add(source);
    return;
  }
  candidates.set(key, { pattern, sources: new Set([source]) });
}

function patternsForStack(stack: TechStackDetection): readonly string[] {
  const commonPatterns = stackPatterns[stack.id];
  if (
    stack.id === 'java' &&
    stack.evidence.some((path) => {
      const baseName = getBaseName(path).toLowerCase();
      return baseName === 'build.gradle' || baseName === 'build.gradle.kts';
    })
  ) {
    return [...commonPatterns, '.gradle/', 'build/'];
  }
  return commonPatterns;
}

export function existingGitignorePatternCoversCandidate(
  existing: string,
  candidate: string,
): boolean {
  if (existing === candidate) return true;
  if (
    existing.startsWith('!') ||
    candidate.startsWith('!') ||
    hasGitPatternMagic(existing) ||
    hasGitPatternMagic(candidate)
  ) {
    return false;
  }

  const existingShape = parseLiteralPattern(existing);
  const candidateShape = parseLiteralPattern(candidate);
  if (!existingShape || !candidateShape) return false;
  if (existingShape.anchored && !candidateShape.anchored) return false;
  if (existingShape.directoryOnly && !candidateShape.directoryOnly) return false;

  if (existingShape.path === candidateShape.path) return true;
  if (existingShape.anchored || existingShape.path.includes('/')) return false;

  return candidateShape.path.split('/').at(-1) === existingShape.path;
}

interface LiteralGitignorePattern {
  readonly anchored: boolean;
  readonly directoryOnly: boolean;
  readonly path: string;
}

function parseLiteralPattern(pattern: string): LiteralGitignorePattern | undefined {
  const anchored = pattern.startsWith('/');
  const directoryOnly = pattern.endsWith('/');
  const start = anchored ? 1 : 0;
  const end = directoryOnly ? -1 : undefined;
  const path = pattern.slice(start, end);
  if (!path) return undefined;
  return { anchored, directoryOnly, path };
}

function hasGitPatternMagic(pattern: string): boolean {
  return (
    pattern.includes('*') ||
    pattern.includes('?') ||
    pattern.includes('[') ||
    pattern.includes('\\')
  );
}

function patternsForFinding(finding: ScanFinding): string[] {
  const extension = getExtension(finding.path);
  const baseName = getBaseName(finding.path).toLowerCase();

  if (finding.ruleId === 'PR001' || finding.ruleId === 'PR011') {
    return [`/${normalizePath(finding.path)}`];
  }
  if (finding.ruleId === 'PR005') {
    return [`/${normalizePath(finding.path)}`];
  }
  if (finding.ruleId === 'PR007') {
    return extension ? [`*${extension}`] : [];
  }
  if (finding.ruleId === 'PR008') {
    if (extension === '.log') return ['*.log'];
    if (extension === '.tmp') return ['*.tmp'];
    if (extension === '.temp') return ['*.temp'];
    if (extension === '.bak') return ['*.bak'];
    if (baseName === '.ds_store') return ['.DS_Store'];
    if (baseName === 'thumbs.db') return ['Thumbs.db'];
  }
  if (finding.ruleId === 'PR006') return ['*.map'];
  return [];
}

function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
