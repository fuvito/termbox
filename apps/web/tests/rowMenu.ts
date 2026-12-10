import type { Page } from '@playwright/test'

// Everything a glossary row can do beyond Search/Unlock is in its Actions menu.
export async function rowAction(page: Page, glossary: string, action: string | RegExp) {
  await page.getByRole('button', { name: `Actions for ${glossary}` }).click()
  await page.getByRole('menuitem', { name: action }).click()
}
