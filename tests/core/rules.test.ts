import { describe, expect, it } from 'vitest';
import {
  analyzeContentRules,
  analyzePathRules,
  analyzeRepositoryRules,
  LARGE_FILE_BYTES,
  RULES,
  VERY_LARGE_FILE_BYTES,
} from '../../src/core';

function ruleIds(findings: ReturnType<typeof analyzePathRules>): string[] {
  return findings.map((finding) => finding.ruleId);
}

function invalidProviderValue(...parts: string[]): string {
  return parts.join('');
}

describe('stable rule registry', () => {
  it('contains exactly PR001 through PR011 in stable order', () => {
    expect(RULES.map((rule) => rule.ruleId)).toEqual([
      'PR001',
      'PR002',
      'PR003',
      'PR004',
      'PR005',
      'PR006',
      'PR007',
      'PR008',
      'PR009',
      'PR010',
      'PR011',
    ]);
  });

  it('gives every rule complete metadata and a callable analyzer', () => {
    for (const rule of RULES) {
      expect(rule.titleKey).toBe(`rules.${rule.ruleId}.title`);
      expect(rule.explanationKey).toBe(`rules.${rule.ruleId}.explanation`);
      expect(rule.remediationKey).toBe(`rules.${rule.ruleId}.remediation`);
      expect(rule.analyze).toBeTypeOf('function');
      expect(rule.analyze({ path: 'safe.txt', content: 'safe' })).toEqual([]);
    }
  });

  it('runs real per-rule analysis through the registry', () => {
    expect(RULES[0]?.analyze({ path: '.env' })).toHaveLength(1);
    expect(RULES[8]?.analyze({ repositoryPaths: ['README.md', '.gitignore'] })).toHaveLength(1);
  });
});

describe('PR001 environment files', () => {
  it.each(['.env', '.env.local', '.env.development', '.env.production', '.env.test'])(
    'flags %s',
    (path) => {
      const finding = analyzePathRules(path, 1).find((item) => item.ruleId === 'PR001');
      expect(finding?.severity).toBe('critical');
    },
  );

  it.each(['.env.example', '.env.sample', '.env.template'])('allows template file %s', (path) => {
    expect(ruleIds(analyzePathRules(path, 1))).not.toContain('PR001');
  });
});

describe('PR002 likely secrets', () => {
  it.each([
    [
      'GitHub',
      `token = '${invalidProviderValue('gh', 'p_', 'INVALID000000000000000000000000000000000000')}'`,
    ],
    ['AWS', `key = '${invalidProviderValue('AK', 'IA', 'INVALID000000000')}'`],
    [
      'OpenAI',
      `key = '${invalidProviderValue('s', 'k-', 'invalid_0000000000000000000000000000')}'`,
    ],
    ['Slack', `key = '${invalidProviderValue('xo', 'xb-', 'invalid-000000000000000000000000')}'`],
    [
      'Slack app',
      `key = '${invalidProviderValue('xa', 'pp-', '1-', 'INVALID-000000000000000000000000')}'`,
    ],
    [
      'Stripe live',
      `key = '${invalidProviderValue('sk', '_live_', 'INVALID00000000000000000000')}'`,
    ],
    [
      'Stripe test secret',
      `key = '${invalidProviderValue('sk', '_test_', 'INVALID00000000000000000000')}'`,
    ],
    [
      'Stripe test restricted',
      `key = '${invalidProviderValue('rk', '_test_', 'INVALID00000000000000000000')}'`,
    ],
  ])('detects an unmistakably invalid %s-shaped fixture', (_kind, content) => {
    const findings = analyzeContentRules('src/config.ts', content);
    expect(findings.filter((finding) => finding.ruleId === 'PR002')).toHaveLength(1);
  });

  it('detects a conservative high-entropy assignment', () => {
    const findings = analyzeContentRules(
      'src/config.ts',
      "const api_key = 'Inv4lid-L0cal-F1xture-XyZ9_abcd'",
    );
    expect(ruleIds(findings)).toContain('PR002');
  });

  it.each([
    'client_secret',
    'clientSecret',
    'access_token',
    'accessToken',
    'auth_token',
    'authToken',
    'refresh_token',
    'refreshToken',
    'secret_key',
    'secretKey',
    'db_password',
    'dbPassword',
    'database_password',
    'databasePassword',
  ])('detects and redacts the explicit derived key %s', (key) => {
    const value = 'Inv4lid-OAuth-F1xture-X9_Z7-Q2-W8';
    const findings = analyzeContentRules('config.json', `{"${key}":"${value}"}`);
    const secret = findings.find((finding) => finding.ruleId === 'PR002');
    expect(secret).toBeDefined();
    expect(secret?.snippet).not.toContain(value);
    expect(secret?.snippet).toContain('Inv4********2-W8');
  });

  it('detects a high-entropy value behind a quoted JSON key', () => {
    const findings = analyzeContentRules(
      'config.json',
      '{"api_key":"Inv4lid-Json-F1xture-A7z9_QwErTy"}',
    );
    const secret = findings.find((finding) => finding.ruleId === 'PR002');
    expect(secret?.snippet).toContain('Inv4********ErTy');
    expect(secret?.snippet).not.toContain('Inv4lid-Json-F1xture-A7z9_QwErTy');
  });

  it('redacts a single-line JSON private_key value before creating a finding', () => {
    const material = 'FAKEONLY_PRIVATE_MATERIAL_Aa19+/000000000000';
    const findings = analyzeContentRules('credentials.json', `{"private_key":"${material}"}`);
    const secret = findings.find((finding) => finding.ruleId === 'PR002');
    expect(secret).toBeDefined();
    expect(secret?.snippet).not.toContain(material);
    expect(secret?.snippet).toContain('FAKE********0000');
  });

  it('detects a private key header', () => {
    const findings = analyzeContentRules(
      'keys/not-a-real-key.txt',
      '-----BEGIN PRIVATE KEY-----\nINVALID FIXTURE ONLY',
    );
    expect(findings.filter((finding) => finding.ruleId === 'PR002')).toHaveLength(1);
  });

  it('does not flag obvious placeholder assignments', () => {
    const findings = analyzeContentRules(
      'src/config.ts',
      "const api_key = 'replace_me_with_a_real_key_value'",
    );
    expect(ruleIds(findings)).not.toContain('PR002');
  });

  it('does not flag a quoted JSON placeholder or Stripe publishable test key', () => {
    expect(
      ruleIds(analyzeContentRules('config.json', '{"api_key":"replace_me_with_a_real_key"}')),
    ).not.toContain('PR002');
    expect(
      ruleIds(
        analyzeContentRules(
          'config.json',
          `{"key":"${invalidProviderValue('pk', '_test_', 'INVALID000000000000000000000000')}"}`,
        ),
      ),
    ).not.toContain('PR002');
  });

  it('does not flag ordinary prose or short values', () => {
    const findings = analyzeContentRules(
      'src/config.ts',
      "const token = 'development'; const note = 'GitHub token documentation'",
    );
    expect(ruleIds(findings)).not.toContain('PR002');
  });

  it('does not flag short derived values, documentation, suffixed names, or short xapp text', () => {
    const content = [
      '{"client_secret":"local","access_token":"development"}',
      'The client_secret and access_token fields are documented here.',
      'const clientSecretName = "Inv4lid-OAuth-F1xture-X9_Z7-Q2-W8";',
      `const example = "${invalidProviderValue('xa', 'pp-', '1-', 'short')}";`,
    ].join('\n');
    expect(ruleIds(analyzeContentRules('src/config.ts', content))).not.toContain('PR002');
  });
});

describe('PR003 merge conflicts', () => {
  it('requires and detects an ordered conflict marker set', () => {
    const findings = analyzeContentRules(
      'src/index.ts',
      '<<<<<<< HEAD\nconst a = 1\n=======\nconst a = 2\n>>>>>>> branch\n',
    );
    const conflict = findings.find((finding) => finding.ruleId === 'PR003');
    expect(conflict).toMatchObject({ severity: 'critical', line: 1 });
  });

  it('ignores isolated separators and incomplete marker sets', () => {
    expect(ruleIds(analyzeContentRules('notes.txt', '=======\nordinary text'))).not.toContain(
      'PR003',
    );
    expect(
      ruleIds(analyzeContentRules('notes.txt', '<<<<<<< HEAD\ntext\n=======\ntext')),
    ).not.toContain('PR003');
  });
});

describe('PR004 debug leftovers', () => {
  it('flags console.log as warning', () => {
    expect(analyzeContentRules('src/a.ts', 'console.log("debug")')).toEqual(
      expect.arrayContaining([expect.objectContaining({ ruleId: 'PR004', severity: 'warning' })]),
    );
  });

  it('flags debugger as warning', () => {
    expect(analyzeContentRules('src/a.js', 'debugger;')).toEqual(
      expect.arrayContaining([expect.objectContaining({ ruleId: 'PR004', severity: 'warning' })]),
    );
  });

  it('flags Python print as warning', () => {
    expect(analyzeContentRules('app.py', 'print("debug")')).toEqual(
      expect.arrayContaining([expect.objectContaining({ ruleId: 'PR004', severity: 'warning' })]),
    );
  });

  it.each(['TODO', 'FIXME'])('flags %s as notice', (marker) => {
    expect(analyzeContentRules('src/a.ts', `// ${marker}: finish this`)).toEqual(
      expect.arrayContaining([expect.objectContaining({ ruleId: 'PR004', severity: 'notice' })]),
    );
  });

  it('ignores debug examples in tests, examples, and Markdown', () => {
    expect(
      ruleIds(analyzeContentRules('tests/a.test.ts', 'console.log("ok") // TODO')),
    ).not.toContain('PR004');
    expect(ruleIds(analyzeContentRules('examples/a.ts', 'debugger;'))).not.toContain('PR004');
    expect(
      ruleIds(analyzeContentRules('README.md', '```js\nconsole.log("docs")\n```')),
    ).not.toContain('PR004');
  });
});

describe('PR005 large files', () => {
  it('flags a file strictly above 5 MiB', () => {
    expect(analyzePathRules('assets/video.bin', LARGE_FILE_BYTES + 1)).toEqual(
      expect.arrayContaining([expect.objectContaining({ ruleId: 'PR005', severity: 'warning' })]),
    );
  });

  it('labels files above 20 MiB as very large while retaining warning severity', () => {
    const finding = analyzePathRules('assets/video.bin', VERY_LARGE_FILE_BYTES + 1).find(
      (item) => item.ruleId === 'PR005',
    );
    expect(finding).toMatchObject({ severity: 'warning' });
    expect(finding?.snippet).toContain('Very large file');
  });

  it('does not flag exactly 5 MiB', () => {
    expect(ruleIds(analyzePathRules('assets/video.bin', LARGE_FILE_BYTES))).not.toContain('PR005');
  });
});

describe('PR006 source maps', () => {
  it.each(['app.js.map', 'public/js/app.js.map', 'release/app.js.map'])(
    'flags published map %s',
    (path) => expect(ruleIds(analyzePathRules(path, 1))).toContain('PR006'),
  );

  it('does not flag a source map under src', () => {
    expect(ruleIds(analyzePathRules('src/app.js.map', 1))).not.toContain('PR006');
  });
});

describe('PR007 local data files', () => {
  it.each(['data.sqlite', 'data.sqlite3', 'data.db', 'data.mdb', 'data.accdb'])(
    'flags %s',
    (path) => expect(ruleIds(analyzePathRules(path, 1))).toContain('PR007'),
  );

  it('does not mistake a SQL migration for a database', () => {
    expect(ruleIds(analyzePathRules('migrations/001_create.sql', 1))).not.toContain('PR007');
  });
});

describe('PR008 logs and temporary files', () => {
  it.each([
    ['app.log', 'warning'],
    ['backup.bak', 'warning'],
    ['cache.tmp', 'notice'],
    ['cache.temp', 'notice'],
    ['.DS_Store', 'notice'],
    ['Thumbs.db', 'notice'],
  ] as const)('flags %s with %s severity', (path, severity) => {
    expect(analyzePathRules(path, 1)).toEqual(
      expect.arrayContaining([expect.objectContaining({ ruleId: 'PR008', severity })]),
    );
  });

  it('does not flag a normal text file', () => {
    expect(ruleIds(analyzePathRules('notes.txt', 1))).not.toContain('PR008');
  });

  it('does not double-classify Thumbs.db as a local database', () => {
    const findings = analyzePathRules('Thumbs.db', 1);
    expect(ruleIds(findings)).toContain('PR008');
    expect(ruleIds(findings)).not.toContain('PR007');
  });
});

describe('PR009 repository essentials', () => {
  it('accepts root essentials case-insensitively', () => {
    expect(analyzeRepositoryRules(['readme.MD', 'License.md', '.GITIGNORE'])).toEqual([]);
  });

  it('reports each missing essential at its specified severity', () => {
    const findings = analyzeRepositoryRules([]);
    expect(findings).toEqual([
      expect.objectContaining({ ruleId: 'PR009', path: 'README.md', severity: 'warning' }),
      expect.objectContaining({ ruleId: 'PR009', path: 'LICENSE', severity: 'notice' }),
      expect.objectContaining({ ruleId: 'PR009', path: '.gitignore', severity: 'warning' }),
    ]);
  });

  it('does not count nested documentation as a root README', () => {
    expect(analyzeRepositoryRules(['docs/README.md', 'LICENSE', '.gitignore'])).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: 'README.md' })]),
    );
  });
});

describe('PR010 archives and executables', () => {
  it.each(['bundle.zip', 'bundle.rar', 'bundle.7z', 'tool.exe', 'tool.dll', 'app.dmg', 'app.pkg'])(
    'flags %s as a notice',
    (path) => {
      expect(analyzePathRules(path, 1)).toEqual(
        expect.arrayContaining([expect.objectContaining({ ruleId: 'PR010', severity: 'notice' })]),
      );
    },
  );

  it('does not flag ordinary source', () => {
    expect(ruleIds(analyzePathRules('src/index.ts', 1))).not.toContain('PR010');
  });
});

describe('PR011 dangerous credentials', () => {
  it.each([
    'service-account.json',
    'credentials.json',
    'id_rsa',
    'id_ed25519',
    'certificates/private-key.pem',
    'certificates/privatekey.pem',
    'certificates/credentials.pem',
    'bundle.p12',
    'bundle.pfx',
  ])('flags %s as critical', (path) => {
    expect(analyzePathRules(path, 1)).toEqual(
      expect.arrayContaining([expect.objectContaining({ ruleId: 'PR011', severity: 'critical' })]),
    );
  });

  it('flags private-key content even when the filename is neutral', () => {
    expect(
      analyzeContentRules('certificates/material.txt', '-----BEGIN RSA PRIVATE KEY-----'),
    ).toEqual(expect.arrayContaining([expect.objectContaining({ ruleId: 'PR011' })]));
  });

  it.each(['ENCRYPTED PRIVATE KEY', 'DSA PRIVATE KEY'])(
    'detects a %s header in a neutral PEM path for both secret rules',
    (keyType) => {
      const findings = analyzeContentRules(
        'certificates/server.pem',
        `-----BEGIN ${keyType}-----\\nFAKEONLY_PRIVATE_MATERIAL\\n-----END ${keyType}-----`,
      );
      expect(ruleIds(findings)).toContain('PR002');
      expect(ruleIds(findings)).toContain('PR011');
    },
  );

  it('does not flag a public certificate merely because it uses PEM', () => {
    expect(ruleIds(analyzePathRules('certificates/public.pem', 1))).not.toContain('PR011');
    expect(ruleIds(analyzePathRules('certificates/public-key.pem', 1))).not.toContain('PR011');
    expect(
      ruleIds(
        analyzeContentRules(
          'certificates/public-key.pem',
          '-----BEGIN PUBLIC KEY-----\\nFAKEONLY_PUBLIC_MATERIAL\\n-----END PUBLIC KEY-----',
        ),
      ),
    ).not.toContain('PR011');
  });
});
