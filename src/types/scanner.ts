export type RuleId =
  | 'PR001'
  | 'PR002'
  | 'PR003'
  | 'PR004'
  | 'PR005'
  | 'PR006'
  | 'PR007'
  | 'PR008'
  | 'PR009'
  | 'PR010'
  | 'PR011';

export type Severity = 'critical' | 'warning' | 'notice' | 'passed';

export type ReadinessStatus = 'Ready' | 'Review' | 'Risky' | 'Stop';

export interface RuleMetadata {
  readonly ruleId: RuleId;
  readonly title: string;
  readonly titleKey: string;
  readonly defaultSeverity: Severity;
  readonly explanation: string;
  readonly explanationKey: string;
  readonly remediation: string;
  readonly remediationKey: string;
}

export interface RuleAnalysisInput {
  readonly path?: string;
  readonly size?: number;
  readonly content?: string;
  readonly repositoryPaths?: readonly string[];
}

export type RuleAnalysisResult = Omit<ScanFinding, 'id'>;

export interface RuleDefinition extends RuleMetadata {
  analyze(input: RuleAnalysisInput): readonly RuleAnalysisResult[];
}

export interface ScanFinding {
  readonly id: string;
  readonly ruleId: RuleId;
  readonly severity: Severity;
  readonly path: string;
  readonly line?: number;
  readonly snippet?: string;
  readonly title: string;
  readonly titleKey: string;
  readonly explanation: string;
  readonly explanationKey: string;
  readonly remediation: string;
  readonly remediationKey: string;
}

export interface FindingCounts {
  readonly critical: number;
  readonly warning: number;
  readonly notice: number;
  readonly passed: number;
  readonly total: number;
}

export interface ScanStats {
  readonly totalFiles: number;
  readonly processedFiles: number;
  readonly scannedFiles: number;
  readonly ignoredFiles: number;
  readonly skippedFiles: number;
  readonly failedFiles: number;
  readonly binaryFiles: number;
  readonly largeFiles: number;
  readonly durationMs: number;
  readonly findings: FindingCounts;
}

export type ScanSkipReason =
  'ignored' | 'binary' | 'too-large-to-read' | 'read-error' | 'file-limit' | 'cancelled';

export interface ScanSkip {
  readonly path: string;
  readonly reason: ScanSkipReason;
  readonly detail: string;
}

export type TechStackId = 'node' | 'python' | 'go' | 'rust' | 'java' | 'godot' | 'unity' | 'dotnet';

export interface TechStackDetection {
  readonly id: TechStackId;
  readonly name: string;
  readonly evidence: readonly string[];
}

export interface GitignoreSuggestion {
  readonly pattern: string;
  readonly sources: readonly string[];
}

export interface ScanLimits {
  readonly maxFiles: number;
  readonly maxTextBytes: number;
  readonly largeFileBytes: number;
  readonly veryLargeFileBytes: number;
}

export interface ScanMetadata {
  readonly pushReadyVersion: string;
  readonly ruleSetVersion: string;
  readonly scannedAt: string;
  readonly durationMs: number;
  readonly cancelled: boolean;
  readonly limits: ScanLimits;
}

export interface ScanReport {
  readonly schemaVersion: '1.0';
  readonly projectName: string;
  readonly findings: readonly ScanFinding[];
  readonly stats: ScanStats;
  readonly score: number;
  readonly status: ReadinessStatus;
  readonly metadata: ScanMetadata;
  readonly skips: readonly ScanSkip[];
  readonly stacks: readonly TechStackDetection[];
  readonly gitignoreSuggestions: readonly GitignoreSuggestion[];
}

export interface ProjectFile {
  readonly path: string;
  readonly size: number;
  readonly lastModified?: number;
  readText(): string | Promise<string>;
}

export type ScanProgressPhase = 'preparing' | 'scanning' | 'finalizing' | 'complete' | 'cancelled';

export interface ScanProgress {
  readonly phase: ScanProgressPhase;
  readonly completedFiles: number;
  readonly totalFiles: number;
  readonly percentage: number;
  readonly currentPath?: string;
}

export interface ScanOptions {
  readonly projectName?: string;
  readonly signal?: AbortSignal;
  readonly onProgress?: (progress: ScanProgress) => void;
  /** Test/replay hook. Defaults to Date.now. */
  readonly now?: () => number;
  /** Test/replay hook. Defaults to the scan start time in ISO format. */
  readonly scannedAt?: string;
}

export type ScanReportJsonV1 = ScanReport;
