import type { RuleId, RuleMetadata } from '../../types';

export const RULE_METADATA: readonly RuleMetadata[] = Object.freeze([
  {
    ruleId: 'PR001',
    title: 'Environment file',
    titleKey: 'rules.PR001.title',
    defaultSeverity: 'critical',
    explanation:
      'A local environment file can contain credentials or machine-specific configuration.',
    explanationKey: 'rules.PR001.explanation',
    remediation: 'Remove the file from version control and commit a placeholder template instead.',
    remediationKey: 'rules.PR001.remediation',
  },
  {
    ruleId: 'PR002',
    title: 'Possible secret',
    titleKey: 'rules.PR002.title',
    defaultSeverity: 'critical',
    explanation:
      'The file contains a high-confidence credential pattern. This is a heuristic finding.',
    explanationKey: 'rules.PR002.explanation',
    remediation:
      'Revoke the value if it was real, remove it from history, and load it from a secure secret store.',
    remediationKey: 'rules.PR002.remediation',
  },
  {
    ruleId: 'PR003',
    title: 'Git merge conflict',
    titleKey: 'rules.PR003.title',
    defaultSeverity: 'critical',
    explanation: 'A complete set of unresolved Git conflict markers was found.',
    explanationKey: 'rules.PR003.explanation',
    remediation: 'Resolve the conflict, remove every marker, and run the relevant tests again.',
    remediationKey: 'rules.PR003.remediation',
  },
  {
    ruleId: 'PR004',
    title: 'Debug or task marker',
    titleKey: 'rules.PR004.title',
    defaultSeverity: 'warning',
    explanation:
      'Debug statements and unfinished task markers can indicate code that is not ready to publish.',
    explanationKey: 'rules.PR004.explanation',
    remediation: 'Remove accidental debug code and resolve or track TODO/FIXME work intentionally.',
    remediationKey: 'rules.PR004.remediation',
  },
  {
    ruleId: 'PR005',
    title: 'Large file',
    titleKey: 'rules.PR005.title',
    defaultSeverity: 'warning',
    explanation: 'Large files make clones and repository history heavier.',
    explanationKey: 'rules.PR005.explanation',
    remediation: 'Confirm the file belongs in Git; otherwise ignore it or manage it with Git LFS.',
    remediationKey: 'rules.PR005.remediation',
  },
  {
    ruleId: 'PR006',
    title: 'Source map',
    titleKey: 'rules.PR006.title',
    defaultSeverity: 'warning',
    explanation:
      'A source map at the repository root or in a public output directory may expose source details.',
    explanationKey: 'rules.PR006.explanation',
    remediation: 'Exclude production source maps unless they are deliberately published.',
    remediationKey: 'rules.PR006.remediation',
  },
  {
    ruleId: 'PR007',
    title: 'Local database',
    titleKey: 'rules.PR007.title',
    defaultSeverity: 'warning',
    explanation: 'A local database file can contain private data or machine-specific state.',
    explanationKey: 'rules.PR007.explanation',
    remediation: 'Export a safe schema or seed fixture and ignore the local database file.',
    remediationKey: 'rules.PR007.remediation',
  },
  {
    ruleId: 'PR008',
    title: 'Log or temporary file',
    titleKey: 'rules.PR008.title',
    defaultSeverity: 'notice',
    explanation:
      'Logs, backups, and operating-system metadata are usually accidental repository content.',
    explanationKey: 'rules.PR008.explanation',
    remediation: 'Remove the generated file and add an appropriate ignore pattern.',
    remediationKey: 'rules.PR008.remediation',
  },
  {
    ruleId: 'PR009',
    title: 'Missing repository essential',
    titleKey: 'rules.PR009.title',
    defaultSeverity: 'warning',
    explanation:
      'A public repository should clearly document its purpose, license, and generated-file policy.',
    explanationKey: 'rules.PR009.explanation',
    remediation: 'Add the missing root-level repository file before publishing.',
    remediationKey: 'rules.PR009.remediation',
  },
  {
    ruleId: 'PR010',
    title: 'Archive or executable',
    titleKey: 'rules.PR010.title',
    defaultSeverity: 'notice',
    explanation:
      'Archives and executables may be intentional, but should be reviewed before publication.',
    explanationKey: 'rules.PR010.explanation',
    remediation: 'Confirm the binary is necessary and reproducible; otherwise remove or ignore it.',
    remediationKey: 'rules.PR010.remediation',
  },
  {
    ruleId: 'PR011',
    title: 'Dangerous credential file',
    titleKey: 'rules.PR011.title',
    defaultSeverity: 'critical',
    explanation: 'The path or content strongly suggests a private key or credential bundle.',
    explanationKey: 'rules.PR011.explanation',
    remediation:
      'Remove the credential, revoke it if needed, and use a secure out-of-repository replacement.',
    remediationKey: 'rules.PR011.remediation',
  },
]);

const rulesById = new Map<RuleId, RuleMetadata>(
  RULE_METADATA.map((rule) => [rule.ruleId, rule] as const),
);

export function getRuleMetadata(ruleId: RuleId): RuleMetadata {
  const rule = rulesById.get(ruleId);
  if (!rule) throw new Error(`Unknown PushReady rule: ${ruleId}`);
  return rule;
}
