import { readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';

export const springBootLog = readFileSync(
  new URL('../src/test/fixtures/spring-boot.log', import.meta.url),
  'utf8',
);

export async function pasteLog(page: Page, text: string) {
  await page.getByLabel('Log text').fill(text);
  await expect(page.getByRole('list', { name: 'Log entries' })).toBeVisible();
}

export function parsedEntries(page: Page) {
  return page.getByRole('region', { name: 'Parsed entries' });
}
