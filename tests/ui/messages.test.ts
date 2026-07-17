import { describe, expect, it } from 'vitest';
import { en, zhCN } from '../../src/i18n';

interface NestedRecord {
  readonly [key: string]: string | NestedRecord;
}

function leafEntries(value: NestedRecord, prefix = ''): readonly [string, string][] {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof child === 'string' ? [[path, child] as const] : leafEntries(child, path);
  });
}

describe('centralized interface messages', () => {
  it('keeps English and Simplified Chinese structurally complete', () => {
    const englishKeys = leafEntries(en as unknown as NestedRecord).map(([key]) => key);
    const chineseKeys = leafEntries(zhCN as unknown as NestedRecord).map(([key]) => key);
    expect(chineseKeys).toEqual(englishKeys);
  });

  it('does not ship empty interface messages', () => {
    for (const [, value] of [
      ...leafEntries(en as unknown as NestedRecord),
      ...leafEntries(zhCN as unknown as NestedRecord),
    ]) {
      expect(value.trim()).not.toBe('');
    }
  });

  it('uses no em dash or en dash in visible copy', () => {
    const copy = [
      ...leafEntries(en as unknown as NestedRecord),
      ...leafEntries(zhCN as unknown as NestedRecord),
    ]
      .map(([, value]) => value)
      .join('\n');
    expect(copy).not.toMatch(/[—–]/);
  });
});
