import type { Page } from '@playwright/test';

export class CompaniesPage {
  constructor(private readonly page: Page) {}

  goto() {
    return this.page.goto('/companies');
  }

  // Opens the dialog, fills it, saves; the app then opens the new company's page
  async addCompany(name: string, details: { city?: string; gstin?: string } = {}) {
    await this.page.getByRole('button', { name: 'New company' }).click();
    const dialog = this.page.getByRole('dialog');
    await dialog.getByLabel('Name').fill(name);
    if (details.city) await dialog.getByLabel('City').fill(details.city);
    if (details.gstin) await dialog.getByLabel('GSTIN').fill(details.gstin);
    await dialog.getByRole('button', { name: 'Add company' }).click();
    await this.page.getByRole('heading', { name }).waitFor();
  }

  search(text: string) {
    return this.page.getByRole('searchbox', { name: 'Search companies' }).fill(text);
  }

  row(name: string) {
    return this.page.getByRole('row').filter({ hasText: name });
  }
}