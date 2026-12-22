import { expect, test } from '@playwright/test';
import { AppShell } from '../pages/app-shell';
import { LoginPage } from '../pages/login-page';
import { seed } from './seed-data';

// Journey 3: what a member may not do. These start signed out and sign in as the member.
test.use({ storageState: { cookies: [], origins: [] } });

test('a member sees no audit log and cannot invite or remove people', async ({
  page,
}) => {
  const login = new LoginPage(page);
  await login.goto();
  await login.signIn(seed.member.email, seed.member.password);
  await expect(
    page.getByRole('heading', { name: `Welcome, ${seed.member.name}` }),
  ).toBeVisible();

  const shell = new AppShell(page);
  await expect(shell.navLink('Audit log')).toHaveCount(0);

  await shell.open('Team');
  await expect(page.getByRole('cell', { name: seed.owner.name })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Invitations' })).toHaveCount(
    0,
  );
  await expect(page.getByRole('button', { name: 'Remove' })).toHaveCount(0);

  await page.goto('/audit'); // typing the address directly
  await expect(
    page.getByText('Only owners and admins can see the audit log.'),
  ).toBeVisible();
});

test('signing out ends the session for every page', async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();
  await login.signIn(seed.member.email, seed.member.password);
  await new AppShell(page).signOut();
  await expect(page).toHaveURL(/\/login$/);

  await page.goto('/deals');
  await expect(page).toHaveURL(/\/login\?next=%2Fdeals$/);
});
