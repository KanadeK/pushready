const directSecretPatterns = [
  /\bgh[pousr]_[a-z0-9]{20,255}\b/gi,
  /\bgithub_pat_[a-z0-9_]{20,255}\b/gi,
  /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g,
  /\bsk-(?:proj-|svcacct-)?[a-z0-9_-]{20,255}\b/gi,
  /\bxox[baprs]-[a-z0-9-]{20,255}\b/gi,
  /\bxapp-\d+-[a-z0-9-]{20,255}\b/gi,
  /\b(?:sk|rk)_(?:live|test)_[a-z0-9]{16,255}\b/gi,
] as const;

const sensitiveKeyName =
  '(?:api[_-]?key|private[_-]?key|client[_-]?secret|access[_-]?token|auth[_-]?token|refresh[_-]?token|secret[_-]?key|(?:db|database)[_-]?password|secret|token|password)';

const assignmentPattern = new RegExp(
  `(^|[^\\w])(["']?)(${sensitiveKeyName})\\2(\\s*[:=]\\s*)(["'\\x60]?)([^\\s"'\\x60,;]{16,})(\\5)`,
  'gim',
);

const detectionAssignmentPattern = new RegExp(
  `(?:^|[^\\w])(["']?)(?:${sensitiveKeyName})\\1\\s*[:=]\\s*(["'\\x60]?)([^\\s"'\\x60,;]{24,})\\2`,
  'gim',
);

const privateKeyLabel = '(?:(?:RSA|EC|OPENSSH|DSA|ENCRYPTED) )?PRIVATE KEY';
const completePrivateKeyPattern = new RegExp(
  `-----BEGIN (${privateKeyLabel})-----[\\s\\S]*?-----END \\1-----`,
  'g',
);
const exposedPrivateKeyLinePattern = new RegExp(
  `-----BEGIN ${privateKeyLabel}-----(?:\\\\[rn]|[^\\r\\n])+`,
  'g',
);
const privateKeyHeaderPattern = new RegExp(`-----BEGIN ${privateKeyLabel}-----`);

const obviousPlaceholderPattern =
  /(?:example|placeholder|replace[_-]?me|your[_-]|dummy|sample|changeme)/i;

export function redactSecret(value: string): string {
  if (value.length <= 8) return '*'.repeat(value.length);
  return `${value.slice(0, 4)}********${value.slice(-4)}`;
}

export function redactSensitiveText(text: string): string {
  let redacted = text
    .replace(completePrivateKeyPattern, '[REDACTED PRIVATE KEY]')
    .replace(exposedPrivateKeyLinePattern, '[REDACTED PRIVATE KEY]');

  for (const pattern of directSecretPatterns) {
    redacted = redacted.replace(pattern, (value) => redactSecret(value));
  }

  redacted = redacted.replace(
    assignmentPattern,
    (
      _match,
      prefix: string,
      keyQuote: string,
      name: string,
      separator: string,
      valueQuote: string,
      value: string,
    ) =>
      `${prefix}${keyQuote}${name}${keyQuote}${separator}${valueQuote}${redactSecret(value)}${valueQuote}`,
  );

  return redacted;
}

export function makeSafeSnippet(line: string, maxLength = 180): string {
  const compact = redactSensitiveText(line).trim().replace(/\s+/g, ' ');
  if (compact.length <= maxLength) return compact;
  return `${compact.slice(0, Math.max(0, maxLength - 1))}…`;
}

export function containsPotentialSecret(text: string): boolean {
  for (const pattern of directSecretPatterns) {
    pattern.lastIndex = 0;
    if (pattern.test(text)) return true;
  }

  detectionAssignmentPattern.lastIndex = 0;
  let match = detectionAssignmentPattern.exec(text);
  while (match) {
    const value = match[3] ?? '';
    if (!obviousPlaceholderPattern.test(value) && hasHighEntropyShape(value)) return true;
    match = detectionAssignmentPattern.exec(text);
  }

  return containsPrivateKeyHeader(text);
}

export function containsPrivateKeyHeader(text: string): boolean {
  return privateKeyHeaderPattern.test(text);
}

function hasHighEntropyShape(value: string): boolean {
  const classes = [
    /[a-z]/.test(value),
    /[A-Z]/.test(value),
    /\d/.test(value),
    /[^a-z0-9]/i.test(value),
  ];
  const uniqueCharacters = new Set(value).size;
  return classes.filter(Boolean).length >= 3 && uniqueCharacters >= 12;
}
