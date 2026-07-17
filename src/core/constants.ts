import type { ScanLimits } from '../types';

export const PUSHREADY_VERSION = '0.1.0' as const;
export const REPORT_SCHEMA_VERSION = '1.0' as const;
export const RULE_SET_VERSION = '1.0.0' as const;

export const MAX_FILES = 5_000;
export const MAX_TEXT_BYTES = 2 * 1024 * 1024;
export const LARGE_FILE_BYTES = 5 * 1024 * 1024;
export const VERY_LARGE_FILE_BYTES = 20 * 1024 * 1024;

export const DEFAULT_SCAN_LIMITS: ScanLimits = Object.freeze({
  maxFiles: MAX_FILES,
  maxTextBytes: MAX_TEXT_BYTES,
  largeFileBytes: LARGE_FILE_BYTES,
  veryLargeFileBytes: VERY_LARGE_FILE_BYTES,
});

export const DEFAULT_IGNORED_DIRECTORIES = Object.freeze([
  '.git',
  'node_modules',
  'dist',
  'build',
  'coverage',
  '.next',
  '.nuxt',
  '.output',
  'vendor',
  'target',
  'bin',
  'obj',
  '.cache',
  '.vite',
  '.idea',
  '.vscode',
] as const);

export const ALLOWED_VSCODE_FILES = Object.freeze([
  'settings.json',
  'tasks.json',
  'launch.json',
] as const);
