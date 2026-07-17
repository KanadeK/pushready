import { getExtension } from './paths';

export const COMMON_BINARY_EXTENSIONS: ReadonlySet<string> = new Set([
  '.7z',
  '.a',
  '.accdb',
  '.avi',
  '.bin',
  '.bmp',
  '.class',
  '.db',
  '.dll',
  '.dmg',
  '.doc',
  '.docx',
  '.eot',
  '.exe',
  '.flac',
  '.gif',
  '.gz',
  '.ico',
  '.jar',
  '.jpeg',
  '.jpg',
  '.mdb',
  '.mov',
  '.mp3',
  '.mp4',
  '.ogg',
  '.otf',
  '.p12',
  '.pdf',
  '.pfx',
  '.pkg',
  '.png',
  '.ppt',
  '.pptx',
  '.rar',
  '.so',
  '.sqlite',
  '.sqlite3',
  '.tar',
  '.tgz',
  '.tif',
  '.tiff',
  '.ttf',
  '.wav',
  '.webm',
  '.webp',
  '.woff',
  '.woff2',
  '.xls',
  '.xlsx',
  '.xz',
  '.zip',
]);

export function isLikelyBinaryPath(path: string): boolean {
  return COMMON_BINARY_EXTENSIONS.has(getExtension(path));
}

export function isLikelyBinaryContent(content: string): boolean {
  const sample = content.slice(0, 8_192);
  if (sample.includes('\0')) return true;
  if (sample.length === 0) return false;

  let suspiciousControls = 0;
  for (let index = 0; index < sample.length; index += 1) {
    const code = sample.charCodeAt(index);
    const isAllowedWhitespace = code === 9 || code === 10 || code === 12 || code === 13;
    if ((code < 32 && !isAllowedWhitespace) || code === 127) suspiciousControls += 1;
  }

  return suspiciousControls / sample.length > 0.08;
}
