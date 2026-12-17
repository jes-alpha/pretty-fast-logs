import { test } from '@playwright/test';
import { pasteLog, springBootLog } from './helpers.ts';

// Run with `npm run screenshots` to refresh the images in docs/screenshots.
test.skip(!process.env.SCREENSHOTS, 'Only when refreshing screenshots');
test.use({ deviceScaleFactor: 2 });

const THEMES = ['midnight', 'dracula', 'light'] as const;

for (const theme of THEMES) {
  test(`spring boot log in ${theme}`, async ({ page }) => {
    await page.addInitScript((value) => {
      localStorage.setItem('pretty-fast-logs:theme', value);
    }, theme);
    await page.goto('./');
    await pasteLog(page, springBootLog);
    await page.screenshot({ path: `docs/screenshots/spring-boot-${theme}.png` });
  });
}

test('http request', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('combobox', { name: 'Sample' }).selectOption('http');
  await page.getByText('Headers (7)').waitFor();
  await page.screenshot({ path: 'docs/screenshots/http-request.png' });
});

test('stack trace', async ({ page }) => {
  await page.goto('./');
  await pasteLog(page, springBootLog);
  await page.getByRole('article', { name: 'Line 6' }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'docs/screenshots/stack-trace.png' });
});
