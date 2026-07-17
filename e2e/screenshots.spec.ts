import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';

const screenshotPath = (name: string) => path.join(process.cwd(), 'docs', name);

async function selectTheme(page: Page, expectedTheme: 'dark' | 'light') {
  const root = page.locator('html');
  for (let attempt = 0; attempt < 4; attempt += 1) {
    if ((await root.getAttribute('data-theme')) === expectedTheme) {
      return;
    }
    await page.getByTestId('theme-toggle').click();
  }
  await expect(root).toHaveAttribute('data-theme', expectedTheme);
}

test('capture the real dark home at 1920x1080', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/');
  await selectTheme(page, 'dark');
  await expect(page.getByTestId('drop-zone')).toBeVisible();
  await page.screenshot({
    path: screenshotPath('screenshot-home.png'),
    animations: 'disabled',
  });
});

test('capture real deterministic results at 1440x900', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await selectTheme(page, 'dark');
  await page.getByTestId('demo-button').click();
  await page.addStyleTag({
    content: '.topbar { position: relative !important; } .skip-link { display: none !important; }',
  });
  const results = page.getByTestId('results');
  await expect(results).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: screenshotPath('screenshot-results.png'),
    animations: 'disabled',
    fullPage: true,
  });
});

test('capture the real light mobile layout at 390x844', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await selectTheme(page, 'light');
  await expect(page.getByTestId('drop-zone')).toBeVisible();
  await page.screenshot({
    path: screenshotPath('screenshot-mobile.png'),
    animations: 'disabled',
    fullPage: true,
  });
});
