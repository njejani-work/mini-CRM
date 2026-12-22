import type { Page } from '@playwright/test';

// The "New deal" dialog, opened from the board or from a company or contact page
export class DealForm {
  constructor(private readonly page: Page) {}

  async fill(deal: { title: string; valueRupees: string; company?: string }) {
    const dialog = this.page.getByRole('dialog');
    await dialog.getByLabel('Title').fill(deal.title);
    await dialog.getByLabel('Value (₹)').fill(deal.valueRupees);
    if (deal.company) await dialog.getByLabel('Company').selectOption({ label: deal.company });
    await dialog.getByRole('button', { name: 'Add deal' }).click();
  }
}