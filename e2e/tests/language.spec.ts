import { expect, test } from '@playwright/test';
import { uniqueUser } from '../fixtures/auth';
import { graphqlOperation } from '../fixtures/plot';

// Journey 6: a writer with a Spanish browser signs up, gets nudo in Spanish,
// and switches to English mid-sentence.
test.use({ locale: 'es-ES', storageState: { cookies: [], origins: [] } });

test('a Spanish browser gets Spanish, and switching to English keeps unsaved text', async ({
  page,
}) => {
  const { email, password } = uniqueUser();
  const html = page.locator('html');
  const editor = page.locator('[data-slate-editor="true"]');

  await page.goto('/login');
  await expect(html).toHaveAttribute('lang', 'es-ES');
  await page.getByRole('button', { name: 'Registrarse' }).click();
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Registrarse' }).click();

  await page.waitForURL(/\/document\/[0-9a-f-]+$/i);
  await expect(editor).toContainText('Tu historia comienza aquí');
  await expect(
    page.getByRole('treeitem', { name: 'Capítulo uno' })
  ).toBeVisible();

  const textSaved = graphqlOperation(page, 'UpdateDocumentContent');
  await editor.click();
  await page.keyboard.press('End');
  await page.keyboard.type(' sin guardar');
  await expect(page.getByText('Cambios sin guardar')).toBeVisible();

  const localeSaved = graphqlOperation(page, 'SetLocale');
  await page.getByRole('button', { name: /^Cuenta:/ }).click();
  await page.getByRole('menuitem', { name: 'Idioma' }).click();
  await page.getByRole('menuitemradio', { name: 'English' }).click();

  await expect(html).toHaveAttribute('lang', 'en-GB');
  await expect(editor).toHaveAccessibleName('Document content');
  await expect(editor).toContainText('sin guardar');
  await Promise.all([localeSaved, textSaved]);

  await page.reload();
  await expect(html).toHaveAttribute('lang', 'en-GB');
  await expect(page.getByRole('button', { name: /^Account:/ })).toBeVisible();
  await expect(editor).toContainText('sin guardar');
});
