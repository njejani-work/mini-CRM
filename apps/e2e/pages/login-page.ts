import type { Page } from '@playwright/test';

// A page object: one class per screen, holding how to find things and how to do things there.
// Tests then read as steps ("sign in"), and a changed label is fixed in one place.
export class LoginPage {
  constructor(private readonly page: Page) {}

  goto() {
    return this.page.goto('/login');
  }

  async signIn(email: string, password: string) {
    await this.page.getByLabel('Email').fill(email);
    await this.page.getByLabel('Password').fill(password);
    await this.page.getByRole('button', { name: 'Sign in' }).click();
  }
}