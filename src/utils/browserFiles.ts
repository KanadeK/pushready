import type { ProjectFile } from '../types';

export interface BrowserProject {
  readonly files: readonly ProjectFile[];
  readonly projectName: string;
  readonly failures: readonly BrowserImportFailure[];
}

export interface BrowserImportFailure {
  readonly path: string;
  readonly detail: string;
}

interface WebkitFileEntry {
  readonly isFile: true;
  readonly isDirectory: false;
  readonly name: string;
  readonly fullPath: string;
  file(success: (file: File) => void, failure?: (error: DOMException) => void): void;
}

interface WebkitDirectoryReader {
  readEntries(
    success: (entries: readonly WebkitEntry[]) => void,
    failure?: (error: DOMException) => void,
  ): void;
}

interface WebkitDirectoryEntry {
  readonly isFile: false;
  readonly isDirectory: true;
  readonly name: string;
  readonly fullPath: string;
  createReader(): WebkitDirectoryReader;
}

type WebkitEntry = WebkitFileEntry | WebkitDirectoryEntry;

interface DataTransferItemWithEntry {
  webkitGetAsEntry?: () => WebkitEntry | null;
}

interface BrowserFileRecord {
  readonly file: File;
  readonly path: string;
}

export function normalizeBrowserPath(path: string): string {
  return path.replaceAll('\\', '/').replace(/^\/+/, '').replace(/\/+/g, '/').replace(/^\.\//, '');
}

function projectFileFromRecord(record: BrowserFileRecord, path: string): ProjectFile {
  return {
    path,
    size: record.file.size,
    lastModified: record.file.lastModified,
    readText: () => record.file.text(),
  };
}

function projectFromRecords(
  records: readonly BrowserFileRecord[],
  preferredName?: string,
  failures: readonly BrowserImportFailure[] = [],
): BrowserProject {
  const normalized = records.map((record) => ({
    ...record,
    path: normalizeBrowserPath(record.path || record.file.name),
  }));
  const firstSegments = new Set(
    normalized.map(({ path }) => (path.includes('/') ? path.split('/')[0] : '')),
  );
  const sharedRoot = firstSegments.size === 1 ? [...firstSegments][0] : '';
  const projectName = preferredName || sharedRoot || 'project';
  const rootPrefix = sharedRoot ? `${sharedRoot}/` : '';

  return {
    projectName,
    failures,
    files: normalized.map((record) => {
      const path =
        rootPrefix && record.path.startsWith(rootPrefix)
          ? record.path.slice(rootPrefix.length)
          : record.path;
      return projectFileFromRecord(record, path || record.file.name);
    }),
  };
}

export function projectFromFileList(fileList: FileList): BrowserProject {
  const records = Array.from(fileList, (file) => ({
    file,
    path: file.webkitRelativePath || file.name,
  }));
  return projectFromRecords(records);
}

function fileFromEntry(entry: WebkitFileEntry): Promise<File> {
  return new Promise((resolve, reject) => {
    try {
      entry.file(resolve, reject);
    } catch (error) {
      reject(error instanceof Error ? error : new Error('Unable to read dropped file entry.'));
    }
  });
}

async function readAllDirectoryEntries(
  reader: WebkitDirectoryReader,
  onFailure: (error: unknown) => void,
): Promise<readonly WebkitEntry[]> {
  const entries: WebkitEntry[] = [];

  for (;;) {
    let batch: readonly WebkitEntry[];
    try {
      batch = await new Promise<readonly WebkitEntry[]>((resolve, reject) => {
        try {
          reader.readEntries(resolve, reject);
        } catch (error) {
          reject(error instanceof Error ? error : new Error('Unable to read dropped directory.'));
        }
      });
    } catch (error) {
      onFailure(error);
      return entries;
    }
    if (batch.length === 0) return entries;
    entries.push(...batch);
  }
}

function failureDetail(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string' &&
    error.message
  ) {
    return error.message;
  }
  return 'The browser could not read this dropped entry.';
}

function recordFailure(failures: BrowserImportFailure[], path: string, error: unknown): void {
  failures.push({
    path: normalizeBrowserPath(path) || 'dropped-entry',
    detail: failureDetail(error),
  });
}

async function walkEntry(
  entry: WebkitEntry,
  records: BrowserFileRecord[],
  failures: BrowserImportFailure[],
): Promise<void> {
  if (entry.isFile) {
    try {
      const file = await fileFromEntry(entry);
      records.push({ file, path: entry.fullPath || file.name });
    } catch (error) {
      recordFailure(failures, entry.fullPath || entry.name, error);
    }
    return;
  }

  let reader: WebkitDirectoryReader;
  try {
    reader = entry.createReader();
  } catch (error) {
    recordFailure(failures, entry.fullPath || entry.name, error);
    return;
  }
  const children = await readAllDirectoryEntries(reader, (error) =>
    recordFailure(failures, entry.fullPath || entry.name, error),
  );
  for (const child of children) await walkEntry(child, records, failures);
}

export async function projectFromDataTransfer(dataTransfer: DataTransfer): Promise<BrowserProject> {
  const entries: WebkitEntry[] = [];
  const failures: BrowserImportFailure[] = [];
  for (const item of Array.from(dataTransfer.items)) {
    try {
      const entry = (item as DataTransferItemWithEntry).webkitGetAsEntry?.() ?? null;
      if (entry) entries.push(entry);
    } catch (error) {
      recordFailure(failures, item.getAsFile()?.name ?? 'dropped-entry', error);
    }
  }

  if (entries.length === 0) {
    const fallback = projectFromFileList(dataTransfer.files);
    return { ...fallback, failures: [...failures, ...fallback.failures] };
  }

  const records: BrowserFileRecord[] = [];
  for (const entry of entries) await walkEntry(entry, records, failures);

  const firstEntry = entries[0];
  const singleRootName =
    entries.length === 1 && firstEntry?.isDirectory ? firstEntry.name : undefined;
  return projectFromRecords(records, singleRootName, failures);
}
