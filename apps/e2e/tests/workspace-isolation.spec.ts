import { expect, test } from '@playwright/test';
import { CompaniesPage } from '../pages/companies-page';
import { LoginPage } from '../pages/login-page';
import { seed, unique } from './seed-data';

// Journey 2: another workspace's people never see your data,
test('a company in one workspace is invisible from another', async ({
  page,
  browser,
}) => {
  // ── Part 1: the owner (already signed in through storageState) adds a company ──
  const name = unique('Confidential Pvt Ltd');
  const companies = new CompaniesPage(page);
  await companies.goto();
  await companies.addCompany(name);
  const companyUrl = page.url(); // remember the address to try it from the other workspace

  // ── Part 2: a second person on a different computer ──
  const otherContext = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  });
  const other = await otherContext.newPage();
  const login = new LoginPage(other);
  await login.goto();
  await login.signIn(
    seed.otherWorkspaceOwner.email,
    seed.otherWorkspaceOwner.password,
  );
  await expect(
    other.getByRole('heading', {
      name: `Welcome, ${seed.otherWorkspaceOwner.name}`,
    }),
  ).toBeVisible();

  // ── Part 3: they search for the company ──
  const otherCompany = new CompaniesPage(other);
  await otherCompany.goto();
  await otherCompany.search(name);
  await expect(other.getByText(`No companies match “${name}”.`)).toBeVisible();

  // ── Part 4: they try the address directly ──
  await other.goto(companyUrl);
  await expect(other.getByRole('alert')).toHaveText(
    'This item no longer exists.',
  );

  // ── Clean up ──
  await otherContext.close(); // close the second browser so it doesn't linger after the test
});
