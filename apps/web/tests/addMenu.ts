import type { Page } from '@playwright/test'

// The glossary picker offers one "Add terms" menu holding "Add term" and "Add many".
export async function addVia(page: Page, item: 'Add term' | 'Add many') {
  await page.getByRole('button', { name: 'Add terms', exact: true }).click()
  await page.getByRole('menuitem', { name: item }).click()
}
