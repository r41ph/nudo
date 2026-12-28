import { expect, test } from '@playwright/test';
import { registerUser } from '../fixtures/auth';

test('Start writing opens the register form', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Start writing' }).first().click();
  await expect(page).toHaveURL('/register');
  await expect(page.getByRole('button', { name: 'Register' })).toBeVisible();
});

test('Log in opens the sign-in form', async ({ page }) => {
  await page.goto('/docs/plot-board');
  await page.getByRole('banner').getByRole('link', { name: 'Log in' }).click();
  await expect(page).toHaveURL('/login');
  await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();
});

test('a writer signs in, reads the site, and goes back to their manuscript', async ({
  page,
  request,
}) => {
  const { creds } = await registerUser(request);
  await page.goto('/login');
  await page.getByLabel('Email').fill(creds.email);
  await page.getByLabel('Password').fill(creds.password);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.waitForURL(/\/project\//);

  await page.goto('/');
  await expect(page).toHaveURL('/');
  await page
    .getByRole('banner')
    .getByRole('link', { name: 'Open Nudo' })
    .click();
  await page.waitForURL(/\/project\//);
});

test('a guide opens in Spanish and back from the language menu', async ({
  page,
}) => {
  await page.goto('/docs/outline');
  const header = page.getByRole('banner');
  await header.getByText('EN', { exact: true }).click();
  await header.getByRole('link', { name: 'Español' }).click();
  await expect(page).toHaveURL('/es/docs/outline');
  await expect(
    page.getByRole('heading', { level: 1, name: 'El esquema' })
  ).toBeVisible();

  await header.getByText('ES', { exact: true }).click();
  await header.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL('/docs/outline');
});
