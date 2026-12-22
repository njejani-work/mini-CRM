import path from 'node:path';
import { expect, test as setup } from '@playwright/test';
import { LoginPage } from '../pages/login-page';
import { seed } from './seed-data';

// Runs before the other tests: sign in as the seeded owner and keep the session cookie
setup('sign in as the owner', async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();
  await login.signIn(seed.owner.email, seed.owner.password);
  await expect(
    page.getByRole('heading', { name: `Welcome, ${seed.owner.name}` }),
  ).toBeVisible();
  // Same place playwright.config.ts reads it from: apps/e2e/.auth, not the folder you ran from
  await page
    .context()
    .storageState({
      path: path.join(import.meta.dirname, '../.auth/owner.json'),
    });
});
