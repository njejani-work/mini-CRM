import type { Page } from '@playwright/test';

// The frame around every signed-in page: sidebar links and the sign-out button
export class AppShell {
  constructor(private readonly page: Page) {}

  open(section: 'Dashboard' | 'Deals' | 'Contacts' | 'Companies' | 'Tasks' | 'Team' | 'Audit log') {
    return this.page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: section }).click();
  }

  navLink(section: string) {
    return this.page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: section });
  }

  signOut() {
    return this.page.getByRole('button', { name: 'Sign out' }).click();
  }
}