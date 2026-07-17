import { expect, test } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('home loads with the local-only promise', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Check your project before you push.',
  );
  await expect(page.getByText(/browser|local/i).first()).toBeVisible();
  await expect(page.getByTestId('drop-zone')).toBeVisible();
});

test('demo scan produces deterministic score and statistics', async ({ page }) => {
  await page.getByTestId('demo-button').click();
  await expect(page.getByTestId('results')).toBeVisible();
  await expect(page.getByTestId('score-value')).toHaveText('44');
  await expect(page.getByTestId('status-value')).toContainText(/Risky/i);
  await expect(page.getByTestId('critical-count')).toHaveText('2');
  await expect(page.getByTestId('warning-count')).toHaveText('2');
  await expect(page.getByTestId('notice-count')).toHaveText('2');
});

test('severity filter narrows the demo findings', async ({ page }) => {
  await page.getByTestId('demo-button').click();
  await page
    .getByTestId('severity-filter')
    .getByRole('button', { name: /critical/i })
    .click();
  await expect(page.locator('article.finding-card[data-severity="critical"]')).toHaveCount(2);
  await expect(page.locator('article.finding-card[data-severity="warning"]')).toHaveCount(0);
});

test('path search can produce an empty filtered state', async ({ page }) => {
  await page.getByTestId('demo-button').click();
  await page.getByTestId('path-search').fill('path-that-does-not-exist');
  await expect(page.getByText(/no (matching|results)|没有匹配/i)).toBeVisible();
});

test('language toggle switches the complete shell to Chinese', async ({ page }) => {
  await page.getByTestId('locale-toggle').click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    '在 push 之前，先给项目做一次体检。',
  );
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
});

test('theme toggle changes the resolved page theme', async ({ page }) => {
  const root = page.locator('html');
  const before = await root.getAttribute('data-theme');
  await page.getByTestId('theme-toggle').click();
  await expect.poll(async () => root.getAttribute('data-theme')).not.toBe(before);
});

test('Markdown report downloads with a stable filename', async ({ page }) => {
  await page.getByTestId('demo-button').click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByTestId('export-markdown').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('pushready-report.md');
});

test('JSON report downloads with a stable filename', async ({ page }) => {
  await page.getByTestId('demo-button').click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByTestId('export-json').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('pushready-report.json');
});

test('mobile viewport has no meaningful horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  const dimensions = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport + 1);
});

test('the app initiates no application or cross-origin requests during a scan', async ({
  page,
}) => {
  const externalRequests: string[] = [];
  const applicationRequests: string[] = [];
  const writeRequests: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.origin !== 'http://127.0.0.1:4399') {
      externalRequests.push(request.url());
    }
    if (['fetch', 'xhr', 'eventsource', 'websocket'].includes(request.resourceType())) {
      applicationRequests.push(`${request.method()} ${request.url()}`);
    }
    if (!['GET', 'HEAD'].includes(request.method())) {
      writeRequests.push(`${request.method()} ${request.url()}`);
    }
  });

  await page.reload();
  const fixtureDirectory = path.join(process.cwd(), 'e2e', 'fixtures', 'browser-project');
  await page.getByTestId('folder-input').setInputFiles(fixtureDirectory);
  await expect(page.getByTestId('results')).toBeVisible();
  expect(externalRequests).toEqual([]);
  expect(applicationRequests).toEqual([]);
  expect(writeRequests).toEqual([]);
});

test('folder input scans a real local fixture directory', async ({ page }) => {
  const fixtureDirectory = path.join(process.cwd(), 'e2e', 'fixtures', 'browser-project');
  await page.getByTestId('folder-input').setInputFiles(fixtureDirectory);
  await expect(page.getByTestId('results')).toBeVisible();
  await expect(
    page.locator('article.finding-card').filter({ hasText: 'PR004' }).first(),
  ).toBeVisible();
});

test('partial scans disclose the skipped path and coverage reason', async ({ page }, testInfo) => {
  const fixtureDirectory = testInfo.outputPath('partial-project');
  await mkdir(fixtureDirectory, { recursive: true });
  await Promise.all([
    writeFile(path.join(fixtureDirectory, 'README.md'), '# Coverage fixture'),
    writeFile(path.join(fixtureDirectory, 'LICENSE'), 'MIT fixture'),
    writeFile(path.join(fixtureDirectory, '.gitignore'), 'node_modules/'),
    writeFile(
      path.join(fixtureDirectory, 'oversized.txt'),
      Buffer.alloc(2 * 1024 * 1024 + 1, 0x61),
    ),
  ]);

  await page.getByTestId('folder-input').setInputFiles(fixtureDirectory);

  await expect(page.getByTestId('results')).toBeVisible();
  const coverage = page.getByTestId('scan-coverage');
  await expect(coverage).toBeVisible();
  await expect(coverage).toContainText('Scan coverage is incomplete');
  await expect(coverage).toContainText('Too large to read');
  await expect(coverage).toContainText('oversized.txt');
  await expect(
    page.getByText('This score reflects only files that could be checked.'),
  ).toBeVisible();
});
