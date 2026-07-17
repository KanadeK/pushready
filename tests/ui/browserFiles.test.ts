import { describe, expect, it } from 'vitest';
import {
  normalizeBrowserPath,
  projectFromDataTransfer,
  projectFromFileList,
} from '../../src/utils/browserFiles';

function fileListOf(...files: File[]): FileList {
  const fileList = { length: files.length, item: (index: number) => files[index] ?? null };
  files.forEach((file, index) => Object.assign(fileList, { [index]: file }));
  return fileList as unknown as FileList;
}

describe('browser project adapter', () => {
  it('normalizes Windows and redundant browser paths', () => {
    expect(normalizeBrowserPath('\\project\\src//main.ts')).toBe('project/src/main.ts');
  });

  it('strips the selected folder root before scanning', () => {
    const readme = new File(['# Demo'], 'README.md', { type: 'text/markdown' });
    const source = new File(['export {}'], 'main.ts', { type: 'text/typescript' });
    Object.defineProperty(readme, 'webkitRelativePath', { value: 'sample/README.md' });
    Object.defineProperty(source, 'webkitRelativePath', { value: 'sample/src/main.ts' });

    const project = projectFromFileList(fileListOf(readme, source));

    expect(project.projectName).toBe('sample');
    expect(project.files.map(({ path }) => path)).toEqual(['README.md', 'src/main.ts']);
    expect(project.files[0]?.size).toBe(readme.size);
    expect(project.failures).toEqual([]);
  });

  it('continues importing sibling entries after file and directory entry failures', async () => {
    const goodFile = new File(['export const ready = true'], 'good.ts', {
      type: 'text/typescript',
    });
    const goodEntry = {
      isFile: true,
      isDirectory: false,
      name: 'good.ts',
      fullPath: '/project/good.ts',
      file: (success: (file: File) => void) => success(goodFile),
    };
    const failedFileEntry = {
      isFile: true,
      isDirectory: false,
      name: 'locked.ts',
      fullPath: '/project/locked.ts',
      file: (_success: (file: File) => void, failure: (error: DOMException) => void) =>
        failure(new DOMException('File permission denied')),
    };
    const failedDirectoryEntry = {
      isFile: false,
      isDirectory: true,
      name: 'private',
      fullPath: '/project/private',
      createReader: () => ({
        readEntries: (
          _success: (entries: readonly unknown[]) => void,
          failure: (error: DOMException) => void,
        ) => failure(new DOMException('Directory permission denied')),
      }),
    };
    const dataTransfer = {
      items: [goodEntry, failedFileEntry, failedDirectoryEntry].map((entry) => ({
        webkitGetAsEntry: () => entry,
        getAsFile: () => null,
      })),
      files: fileListOf(),
    } as unknown as DataTransfer;

    const project = await projectFromDataTransfer(dataTransfer);

    expect(project.files.map(({ path }) => path)).toEqual(['good.ts']);
    expect(project.failures).toHaveLength(2);
    expect(project.failures.map(({ path }) => path)).toEqual([
      'project/locked.ts',
      'project/private',
    ]);
    expect(project.failures.map(({ detail }) => detail)).toEqual([
      'File permission denied',
      'Directory permission denied',
    ]);
  });
});
