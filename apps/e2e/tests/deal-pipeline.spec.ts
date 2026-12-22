import { expect, test } from '@playwright/test';
import { AppShell } from '../pages/app-shell';
import { CompaniesPage } from '../pages/companies-page';
import { DealBoardPage } from '../pages/deal-board-page';
import { DealForm } from '../pages/deal-form';
import { unique } from './seed-data';

// Journey 1: the core of a CRM. A new customer becomes a deal, moves through the pipeline,
// and the win shows on the dashboard.
test('a deal goes from a new company to won, and the dashboard counts it', async ({ page }) => {
  const company = unique('Kaveri Textiles');
  const deal = unique('Uniforms for 200 staff');
  const shell = new AppShell(page);
  const companies = new CompaniesPage(page);
  const board = new DealBoardPage(page);

  // How many deals were won this month before we start
  await page.goto('/');
  const wonCount = page
    .locator('[data-slot=card]')
    .filter({ hasText: 'Won this month' })
    .getByText(/^\d+ deals?$/); // the small "2 deals" line under the amount
  const wonBefore = Number((await wonCount.textContent())?.split(' ')[0]);

  await companies.goto();
  await companies.addCompany(company, { city: 'Mysuru' });

  await page.getByRole('button', { name: 'Add deal' }).click();
  await new DealForm(page).fill({ title: deal, valueRupees: '2,50,000' });
  await expect(page.getByRole('link', { name: deal })).toBeVisible();

  await shell.open('Deals');
  await expect(board.card(deal)).toContainText('₹2,50,000');
  await expect(board.column('Lead')).toContainText(deal);

  await board.dragTo(deal, 'Qualified');
  await expect(board.column('Qualified')).toContainText(deal);

  await board.moveWithSelect(deal, 'Won');
  await expect(board.column('Won')).toContainText(deal);

  await page.reload(); // the move was saved, not only shown
  await expect(board.column('Won')).toContainText(deal);

  await shell.open('Dashboard');
  await expect(wonCount).toHaveText(new RegExp(`^${wonBefore + 1} deals?$`));

  await shell.open('Audit log'); // and the change was recorded
  await expect(page.getByText('stage: Qualified → Won').first()).toBeVisible();
});