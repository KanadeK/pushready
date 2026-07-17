import { describe, expect, it } from 'vitest';
import {
  calculateScore,
  getReadinessStatus,
  isIgnoredPath,
  isLikelyBinaryContent,
  isLikelyBinaryPath,
  normalizePath,
  redactSecret,
  redactSensitiveText,
} from '../../src/core';
import type { RuleId, Severity } from '../../src/core';

describe('path normalization and ignores', () => {
  it('normalizes Windows separators, drive roots, and dot segments', () => {
    expect(normalizePath('C:\\project\\src\\.\\nested\\..\\index.ts')).toBe('project/src/index.ts');
  });

  it('collapses repeated separators and prevents upward traversal', () => {
    expect(normalizePath('../../project//src///index.ts')).toBe('project/src/index.ts');
  });

  it.each([
    '.git/config',
    'node_modules/pkg/index.js',
    'src/dist/app.js',
    '.idea/workspace.xml',
    '.vscode/extensions.json',
  ])('ignores default path %s', (path) => {
    expect(isIgnoredPath(path)).toBe(true);
  });

  it.each(['.vscode/settings.json', '.vscode/tasks.json', '.vscode/launch.json'])(
    'allows VS Code exception %s',
    (path) => expect(isIgnoredPath(path)).toBe(false),
  );

  it('still ignores a VS Code exception nested inside another ignored directory', () => {
    expect(isIgnoredPath('node_modules/.vscode/settings.json')).toBe(true);
  });
});

describe('binary detection', () => {
  it.each(['image.png', 'archive.zip', 'program.exe', 'font.woff2', 'data.sqlite'])(
    'recognizes binary extension %s',
    (path) => expect(isLikelyBinaryPath(path)).toBe(true),
  );

  it('does not classify normal source extensions as binary', () => {
    expect(isLikelyBinaryPath('src/index.ts')).toBe(false);
  });

  it('detects a NUL byte and a high control-byte ratio', () => {
    expect(isLikelyBinaryContent('hello\0world')).toBe(true);
    expect(isLikelyBinaryContent('\u0001\u0002\u0003\u0004normal')).toBe(true);
  });

  it('accepts normal Unicode text', () => {
    expect(isLikelyBinaryContent('在 push 之前，先检查项目。\n')).toBe(false);
  });
});

describe('sensitive-value redaction', () => {
  const fake = ['gh', 'p_', 'INVALID000000000000000000000000000000000000'].join('');

  it('shows at most four prefix and suffix characters', () => {
    expect(redactSecret(fake)).toBe(['gh', 'p_', '********0000'].join(''));
  });

  it('redacts a token embedded in a line without losing surrounding context', () => {
    const redacted = redactSensitiveText(`export const token = '${fake}'`);
    expect(redacted).toContain(`export const token = '${['gh', 'p_', '********0000'].join('')}'`);
    expect(redacted).not.toContain(fake);
  });

  it('redacts quoted JSON secret keys and Stripe test secrets', () => {
    const jsonValue = 'Inv4lid-Json-F1xture-A7z9_QwErTy';
    const stripeValue = ['sk', '_test_', 'INVALID00000000000000000000'].join('');
    const redacted = redactSensitiveText(`{"api_key":"${jsonValue}","stripe":"${stripeValue}"}`);
    expect(redacted).not.toContain(jsonValue);
    expect(redacted).not.toContain(stripeValue);
    expect(redacted).toContain('Inv4********ErTy');
    expect(redacted).toContain(['sk', '_t', '********0000'].join(''));
  });

  it('redacts every explicit derived credential key and Slack app token', () => {
    const value = 'Inv4lid-OAuth-F1xture-X9_Z7-Q2-W8';
    for (const key of [
      'client_secret',
      'clientSecret',
      'access_token',
      'authToken',
      'refresh_token',
      'secret_key',
      'db_password',
      'databasePassword',
    ]) {
      expect(redactSensitiveText(`{"${key}":"${value}"}`)).not.toContain(value);
    }

    const slack = ['xa', 'pp-', '1-', 'INVALID-000000000000000000000000'].join('');
    expect(redactSensitiveText(slack)).toBe('xapp********0000');
  });

  it('removes complete material from JSON-escaped private keys', () => {
    const material = 'FAKEONLY_PRIVATE_MATERIAL_Aa19+/000000000000';
    const value = `-----BEGIN ENCRYPTED PRIVATE KEY-----\\n${material}\\n-----END ENCRYPTED PRIVATE KEY-----`;
    const redacted = redactSensitiveText(`{"private_key":"${value}"}`);
    expect(redacted).not.toContain(material);
    expect(redacted).toContain('[REDACTED PRIVATE KEY]');
  });

  it('fully masks short values', () => {
    expect(redactSecret('short')).toBe('*****');
  });
});

describe('pure capped scoring', () => {
  function findings(ruleId: RuleId, severity: Severity, count: number) {
    return Array.from({ length: count }, () => ({ ruleId, severity }));
  }

  it('starts at 100 and applies the documented base deductions', () => {
    expect(calculateScore([])).toBe(100);
    expect(
      calculateScore([
        { ruleId: 'PR001', severity: 'critical' },
        { ruleId: 'PR004', severity: 'warning' },
        { ruleId: 'PR008', severity: 'notice' },
      ]),
    ).toBe(72);
  });

  it('caps repeated critical findings from one rule at 40 points', () => {
    expect(calculateScore(findings('PR002', 'critical', 100))).toBe(60);
  });

  it('caps repeated warnings at 18 and notices at 6 per rule', () => {
    expect(
      calculateScore([...findings('PR004', 'warning', 100), ...findings('PR004', 'notice', 100)]),
    ).toBe(76);
  });

  it('never drops below zero across independent rule caps', () => {
    const many = (['PR001', 'PR002', 'PR003', 'PR011'] as const).flatMap((ruleId) =>
      findings(ruleId, 'critical', 3),
    );
    expect(calculateScore(many)).toBe(0);
  });

  it.each([
    [100, 'Ready'],
    [90, 'Ready'],
    [89, 'Review'],
    [70, 'Review'],
    [69, 'Risky'],
    [40, 'Risky'],
    [39, 'Stop'],
    [0, 'Stop'],
  ] as const)('maps score %i to %s', (score, status) => {
    expect(getReadinessStatus(score)).toBe(status);
  });
});
