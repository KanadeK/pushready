import type { ScanSkip, ScanSkipReason } from '../../types';
import type { BrowserImportFailure } from '../../utils/browserFiles';

const materialGapReasons: ReadonlySet<ScanSkipReason> = new Set([
  'too-large-to-read',
  'read-error',
  'file-limit',
  'cancelled',
]);

export function hasMaterialCoverageGap(
  skips: readonly ScanSkip[],
  importFailures: readonly BrowserImportFailure[] = [],
): boolean {
  return importFailures.length > 0 || skips.some(({ reason }) => materialGapReasons.has(reason));
}
