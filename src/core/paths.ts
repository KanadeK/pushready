import { ALLOWED_VSCODE_FILES, DEFAULT_IGNORED_DIRECTORIES } from './constants';

const ignoredDirectorySet: ReadonlySet<string> = new Set(
  DEFAULT_IGNORED_DIRECTORIES.map((directory) => directory.toLowerCase()),
);
const allowedVscodeFileSet: ReadonlySet<string> = new Set(ALLOWED_VSCODE_FILES);

export function normalizePath(input: string): string {
  const slashPath = input.replaceAll('\\', '/').replace(/\/+/g, '/');
  const rawSegments = slashPath.split('/');
  const segments: string[] = [];

  for (const segment of rawSegments) {
    if (segment === '' || segment === '.') continue;
    if (/^[a-z]:$/i.test(segment) && segments.length === 0) continue;
    if (segment === '..') {
      segments.pop();
      continue;
    }
    segments.push(segment);
  }

  return segments.join('/');
}

export function getBaseName(path: string): string {
  const normalized = normalizePath(path);
  const separator = normalized.lastIndexOf('/');
  return separator === -1 ? normalized : normalized.slice(separator + 1);
}

export function getExtension(path: string): string {
  const baseName = getBaseName(path);
  const dot = baseName.lastIndexOf('.');
  return dot <= 0 ? '' : baseName.slice(dot).toLowerCase();
}

export function isRootPath(path: string): boolean {
  return !normalizePath(path).includes('/');
}

export function isIgnoredPath(path: string): boolean {
  const segments = normalizePath(path).toLowerCase().split('/').filter(Boolean);

  for (let index = 0; index < segments.length - 1; index += 1) {
    const segment = segments[index];
    if (!segment || !ignoredDirectorySet.has(segment)) continue;

    if (segment === '.vscode') {
      const remainder = segments.slice(index + 1);
      const isAllowedException =
        remainder.length === 1 && allowedVscodeFileSet.has(remainder[0] ?? '');
      if (isAllowedException) continue;
    }

    return true;
  }

  return false;
}

export function comparePaths(left: string, right: string): number {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

export function isTestOrExamplePath(path: string): boolean {
  const normalized = normalizePath(path).toLowerCase();
  const segments = normalized.split('/');
  const baseName = segments.at(-1) ?? '';

  if (
    segments.some((segment) =>
      ['test', 'tests', '__tests__', 'spec', 'specs', 'fixtures', 'examples'].includes(segment),
    )
  ) {
    return true;
  }

  return /(?:^|[._-])(?:test|spec|example)(?:[._-]|$)/.test(baseName);
}
