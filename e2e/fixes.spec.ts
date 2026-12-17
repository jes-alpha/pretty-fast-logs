import { expect, test } from '@playwright/test';
import { parsedEntries, pasteLog } from './helpers.ts';

// Jes's example: the quote before "status" is missing.
const BROKEN = String.raw`{"time":"2026-03-01T10:15:04.002Z","level":"info","msg":"GET /api/orders",status":200,"durationMs":18,"requestId":"req_7f3a"}`;
const jsonLog = [
  String.raw`{"time":"2026-03-01T10:15:03.120Z","level":"info","msg":"Server listening","port":8080}`,
  String.raw`{"time":"2026-03-01T10:15:03.981Z","level":"debug","msg":"Cache warmed","items":412}`,
  BROKEN,
  String.raw`{"time":"2026-03-01T10:15:05.310Z","level":"warn","msg":"Slow query","durationMs":812,}`,
  String.raw`{"time":"2026-03-01T10:15:06.007Z","level":"error","msg":"Payment declined","orderId":"ord_19"}`,
].join('\n');

test.beforeEach(async ({ page }) => {
  await page.goto('./');
});

test('a broken JSON line is flagged, not fixed, until asked', async ({ page }) => {
  await pasteLog(page, jsonLog);
  const parsed = parsedEntries(page);
  await expect(parsed.getByText('2 lines need a look, 2 fixable')).toBeVisible();
  await expect(parsed.getByRole('switch', { name: 'Auto-fix' })).toHaveAttribute(
    'aria-checked',
    'false',
  );

  const card = page.getByRole('article', { name: 'Line 3' });
  const problem = card.getByRole('note', { name: 'Problem on line 3' });
  await expect(problem.getByText('Broken JSON.')).toBeVisible();
  await expect(problem.getByText('Added the missing opening quote of key "status"')).toBeVisible();
  // The original text is still what's shown.
  await expect(card.getByText(BROKEN)).toBeVisible();

  await problem.getByRole('button', { name: 'Fix this line' }).click();

  const fixed = card.getByRole('note', { name: 'Fixed line 3' });
  await expect(fixed.getByText('Fixed:')).toBeVisible();
  await expect(card.getByText('GET /api/orders', { exact: true })).toBeVisible();
  await expect(card.getByText('req_7f3a')).toBeVisible();

  await fixed.getByRole('button', { name: 'Compare with original' }).click();
  await expect(fixed.getByText(BROKEN)).toBeVisible();

  await fixed.getByRole('button', { name: 'Undo fix' }).click();
  await expect(card.getByRole('note', { name: 'Problem on line 3' })).toBeVisible();
});

test('the Fixed note can be dismissed, leaving the header pill to bring it back', async ({
  page,
}) => {
  await pasteLog(page, jsonLog);
  const card = page.getByRole('article', { name: 'Line 3' });
  await card.getByRole('button', { name: 'Fix this line' }).click();

  await card.getByRole('button', { name: 'Dismiss this note' }).click();
  await expect(card.getByRole('note')).toHaveCount(0);
  const pill = card.getByRole('button', { name: 'Fixed', exact: true });
  await expect(pill).toHaveAttribute('aria-expanded', 'false');
  await expect(card.getByText('GET /api/orders', { exact: true })).toBeVisible();

  await pill.click();
  await expect(card.getByRole('note', { name: 'Fixed line 3' })).toBeVisible();
});

test('auto-fix applies every safe fix and keeps the lines marked', async ({ page }) => {
  await pasteLog(page, jsonLog);
  await parsedEntries(page)
    .getByRole('switch', { name: /Auto-fix/ })
    .click();

  await expect(
    page.getByRole('note', { name: 'Fixed line 3' }).getByText('Auto-fixed:'),
  ).toBeVisible();
  await expect(
    page.getByRole('note', { name: 'Fixed line 4' }).getByText('Removed 1 trailing comma'),
  ).toBeVisible();
  await expect(page.getByRole('note', { name: /Problem on line/ })).toHaveCount(0);
});

test('the issue bar filters, jumps, and fixes or undoes everything', async ({ page }) => {
  await pasteLog(page, jsonLog);
  const parsed = parsedEntries(page);
  const bar = parsed.getByRole('group', { name: 'Lines that need a look' });

  await bar.getByRole('button', { name: 'Only these' }).click();
  await expect(parsed.getByText('2 of 5 entries')).toBeVisible();
  await bar.getByRole('button', { name: 'Only these' }).click();

  await bar.getByRole('button', { name: /Next line that needs a look/ }).click();
  await expect(bar.getByRole('status')).toHaveText('Line 3, 1 of 2');
  await bar.getByRole('button', { name: /Next line that needs a look/ }).click();
  await expect(bar.getByRole('status')).toHaveText('Line 4, 2 of 2');

  await bar.getByRole('button', { name: 'Fix all' }).click();
  await expect(bar.getByText('(2 fixed)')).toBeVisible();
  await expect(page.getByRole('note', { name: /Problem on line/ })).toHaveCount(0);
  await expect(bar.getByRole('button', { name: 'Fix all' })).toBeDisabled();

  await bar.getByRole('button', { name: 'Undo all' }).click();
  await expect(page.getByRole('note', { name: /Problem on line/ })).toHaveCount(2);
});

test('compare highlights the added quote, and the fixed line can be copied', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await pasteLog(page, jsonLog);
  const card = page.getByRole('article', { name: 'Line 3' });
  await card.getByRole('button', { name: 'Fix this line' }).click();
  await card.getByRole('button', { name: 'Compare with original' }).click();
  await expect(card.locator('ins')).toHaveText(['"']);
  await expect(card.locator('del')).toHaveCount(0);

  await card.getByRole('button', { name: 'Copy fixed text' }).click();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain(',"status":200');
});

test('auto-fix is remembered after a reload', async ({ page }) => {
  await pasteLog(page, jsonLog);
  await parsedEntries(page).getByRole('switch', { name: 'Auto-fix' }).click();
  await page.reload();
  await pasteLog(page, jsonLog);
  await expect(parsedEntries(page).getByRole('switch', { name: 'Auto-fix' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await expect(page.getByRole('note', { name: 'Fixed line 3' })).toBeVisible();
});

test('a pretty-printed JSON log reads as one entry per object', async ({ page }) => {
  await pasteLog(
    page,
    [
      '{',
      '  "level": "info",',
      '  "msg": "Server listening"',
      '}',
      '{',
      '  "level": "warn",',
      '  "msg": "Slow query"',
      '}',
    ].join('\n'),
  );
  const parsed = parsedEntries(page);
  await expect(parsed.getByText('2 entries')).toBeVisible();
  await expect(page.getByRole('article', { name: 'Line 5' }).getByText('Slow query')).toBeVisible();
});

test('compact rows say Issue or Fixed in words', async ({ page }) => {
  await pasteLog(page, jsonLog);
  const parsed = parsedEntries(page);
  await parsed.getByRole('button', { name: 'Compact' }).click();
  await expect(parsed.getByText('Issue', { exact: true })).toHaveCount(2);
  await parsed.getByRole('switch', { name: /Auto-fix/ }).click();
  await expect(parsed.getByText('Fixed', { exact: true })).toHaveCount(2);
});

test.describe('screenshots', () => {
  test.skip(!process.env.SCREENSHOTS, 'Only when refreshing screenshots');
  test.use({ deviceScaleFactor: 2 });

  for (const theme of ['midnight', 'light'] as const) {
    test(`broken and fixed JSON in ${theme}`, async ({ page }) => {
      await page.addInitScript((value) => {
        localStorage.setItem('pretty-fast-logs:theme', value);
      }, theme);
      await page.goto('./');
      await pasteLog(page, jsonLog);
      await page
        .getByRole('article', { name: 'Line 3' })
        .getByRole('button', { name: 'Fix this line' })
        .click();
      await page
        .getByRole('note', { name: 'Fixed line 3' })
        .getByRole('button', { name: 'Compare with original' })
        .click();
      await page.screenshot({ path: `docs/screenshots/json-fix-${theme}.png` });
    });
  }

  test('fixed note dismissed', async ({ page }) => {
    await page.goto('./');
    await pasteLog(page, jsonLog);
    const card = page.getByRole('article', { name: 'Line 3' });
    await card.getByRole('button', { name: 'Fix this line' }).click();
    await card.getByRole('button', { name: 'Dismiss this note' }).click();
    await card.screenshot({ path: 'docs/screenshots/json-fix-dismissed.png' });
  });
});
