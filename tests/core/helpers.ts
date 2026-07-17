import type { ProjectFile } from '../../src/core';

export function projectFile(
  path: string,
  content = '',
  size = new TextEncoder().encode(content).byteLength,
): ProjectFile {
  return { path, size, readText: () => content };
}

export function repositoryFiles(...files: readonly ProjectFile[]): ProjectFile[] {
  return [
    projectFile('README.md', '# Test project\n'),
    projectFile('LICENSE', 'MIT\n'),
    projectFile('.gitignore', ''),
    ...files,
  ];
}
