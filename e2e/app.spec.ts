import { expect, test } from '@playwright/test';
import { parsedEntries, pasteLog, springBootLog } from './helpers.ts';

test.beforeEach(async ({ page }) => {
  await page.goto('./');
});

test('a pasted Spring Boot log shows chips, JSON blocks and an open stack trace', async ({
  page,
}) => {
  await pasteLog(page, springBootLog);
  const parsed = parsedEntries(page);

  await expect(parsed.getByText('Java / Spring')).toBeVisible();
  await expect(parsed.getByText('8 entries')).toBeVisible();

  const userCard = page.getByRole('article', { name: 'Line 3' });
  await expect(userCard.getByText('nio-8080-exec-1')).toBeVisible();
  await expect(userCard.getByText('PID 18420')).toBeVisible();
  await expect(userCard.getByText('c.e.order.service.UserService')).toBeVisible();
  await expect(userCard.getByText('JSON object (4 keys)')).toBeVisible();
  await expect(userCard.getByText('"alice_dev"')).toBeVisible();

  const errorCard = page.getByRole('article', { name: 'Line 6' });
  await expect(errorCard.getByText('Stack trace (12 lines)')).toBeVisible();
  await expect(errorCard.getByText(/Caused by: java\.net\.ConnectException/)).toBeVisible();
});

test('every sample is detected as the right format', async ({ page }) => {
  const expectations: [sample: string, label: string][] = [
    ['spring', 'Java / Spring'],
    ['http', 'Java / Spring'],
    ['json', 'JSON lines'],
    ['plain', 'Java / Spring'],
    ['logfmt', 'logfmt'],
    ['access', 'Access log'],
    ['syslog', 'Syslog'],
  ];
  for (const [sample, label] of expectations) {
    await page.getByRole('combobox', { name: 'Sample' }).selectOption(sample);
    await expect(parsedEntries(page).getByText(label, { exact: true })).toBeVisible();
  }
});

test('HTTP requests get a header table that can be filtered', async ({ page }) => {
  await page.getByRole('combobox', { name: 'Sample' }).selectOption('http');
  const card = page.getByRole('article', { name: 'Line 1' });

  await expect(
    card.getByText('https://api.example.com/v1/password-resets', { exact: true }),
  ).toBeVisible();
  await expect(card.getByText('Headers (7)')).toBeVisible();
  await card.getByRole('searchbox', { name: 'Filter headers' }).fill('agent');
  await expect(card.getByText('user-agent', { exact: true })).toBeVisible();
  await expect(card.getByText('content-type', { exact: true })).toBeHidden();
});

test('search highlights matches and level chips filter', async ({ page }) => {
  await pasteLog(page, springBootLog);
  const parsed = parsedEntries(page);

  // "/" only jumps to search when you're not typing somewhere else.
  await page.getByLabel('Log text').blur();
  await page.keyboard.press('/');
  await page.keyboard.type('userId');
  await expect(parsed.getByText('2 of 8 entries')).toBeVisible();
  await expect(parsed.locator('mark').first()).toBeVisible();

  await page.getByRole('searchbox', { name: 'Search logs' }).fill('');
  await page.getByRole('button', { name: /^info/i }).click();
  await expect(parsed.getByText('4 of 8 entries')).toBeVisible();
});

test('the theme choice survives a reload', async ({ page }) => {
  await page.getByRole('button', { name: /Colour theme/ }).click();
  await page.getByRole('menuitemradio', { name: /Nord/ }).click();
  await page.reload();

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'nord');
  await expect(page.getByRole('button', { name: 'Colour theme: Nord' })).toBeVisible();
});

test('parsing still works when the background worker cannot load', async ({ page }) => {
  await page.route(/parser\.worker/, (route) => route.abort());
  await page.goto('./');
  await pasteLog(page, springBootLog);

  await expect(parsedEntries(page).getByText('8 entries')).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('a 9 MB file opens quickly and starts in the compact view', async ({ page }) => {
  const levels = ['INFO', 'DEBUG', 'WARN', 'ERROR', 'INFO', 'INFO'];
  const lines: string[] = [];
  for (let size = 0, i = 0; size < 9_000_000; i++) {
    const line = `2026-03-01T10:15:00.000+01:00 ${levels[i % 6] ?? 'INFO'} 18420 --- [exec-${i % 9}] c.e.shop.OrderService : Handled order ${i} payload: {"id": ${i}}`;
    lines.push(line);
    size += line.length + 1;
  }

  const started = Date.now();
  await page.getByTestId('file-input').setInputFiles({
    name: 'big.log',
    mimeType: 'text/plain',
    buffer: Buffer.from(lines.join('\n')),
  });
  await expect(
    parsedEntries(page).getByText(`${lines.length.toLocaleString('en-US')} entries`),
  ).toBeVisible();
  expect(Date.now() - started).toBeLessThan(5_000);

  await expect(page.getByRole('button', { name: 'Compact' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByText('Too big to edit here')).toBeVisible();
});

test('files over 10 MB are refused with a clear message', async ({ page }) => {
  await page.getByTestId('file-input').setInputFiles({
    name: 'huge.log',
    mimeType: 'text/plain',
    buffer: Buffer.alloc(10 * 1024 * 1024 + 1, 'a'),
  });
  await expect(page.getByRole('alert')).toContainText('The limit is 10.0 MB');
});
