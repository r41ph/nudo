import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { registerUser } from '../fixtures/auth';
import { graphqlOperation, signInAndStartPlot } from '../fixtures/plot';

const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const DOCUMENT_URL = /\/project\/([0-9a-f-]+)\/document\/[0-9a-f-]+$/i;

type Screen =
  | 'empty project page'
  | 'document page'
  | 'plot page'
  | 'language submenu'
  | 'project title dialog'
  | 'delete document dialog'
  | 'delete project dialog'
  | 'plot card editor dialog';

// Baseline, matched exactly: remove an entry with its fix, never add one.
// See .claude/rules/accessibility.md.
const KNOWN_VIOLATIONS: Partial<Record<Screen, string[]>> = {};

// Accepted exception, see .claude/rules/accessibility.md. The page Radix hides
// behind the menu is scanned with every rule by the 'document page' test.
const SKIPPED_RULES: Partial<Record<Screen, string[]>> = {
  'language submenu': ['aria-hidden-focus'],
};

async function expectOnlyKnownViolations(page: Page, screen: Screen) {
  // Mid-fade colours would fail contrast. Endless animations never finish.
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().endTime !== Infinity)
        .map((a) => a.finished)
    )
  );

  const { violations } = await new AxeBuilder({ page })
    .withTags(WCAG_22_AA)
    .disableRules(SKIPPED_RULES[screen] ?? [])
    .analyze();
  const details = violations.flatMap((v) =>
    v.nodes.map((node) => `${v.id}: ${node.target.join(' ')}`)
  );
  expect(
    violations.map((v) => v.id).sort(),
    `axe on the ${screen}:\n${details.join('\n')}`
  ).toEqual([...(KNOWN_VIOLATIONS[screen] ?? [])].sort());
}

async function expectWelcomeDocument(page: Page) {
  await page.waitForURL(DOCUMENT_URL);
  await expect(page.locator('[data-slate-editor="true"]')).toContainText(
    'Your Story Starts Here'
  );
}

async function openWelcomeDocument(page: Page) {
  await page.goto('/');
  await expectWelcomeDocument(page);
}

async function openProjectAction(page: Page, action: RegExp) {
  await page.getByRole('button', { name: /^Account:/ }).click();
  await page.getByRole('menuitem', { name: 'Projects' }).click();
  await page.getByRole('menuitem', { name: action }).click();
}

async function openDeleteChapterOne(page: Page) {
  await page.getByRole('treeitem', { name: 'Chapter One' }).hover();
  await page.getByRole('button', { name: 'Actions for Chapter One' }).click();
  await page.getByRole('menuitem', { name: 'Delete…' }).click();
  const dialog = page.getByRole('alertdialog', { name: /Chapter One/ });
  await expect(dialog).toBeVisible();
  return dialog;
}

test('document page', async ({ page }) => {
  await openWelcomeDocument(page);
  await expect(
    page.getByRole('treeitem', { name: 'Welcome Document' })
  ).toBeVisible();
  await expectOnlyKnownViolations(page, 'document page');
});

test('language submenu', async ({ page }) => {
  await openWelcomeDocument(page);
  await page.getByRole('button', { name: /^Account:/ }).click();
  await page.getByRole('menuitem', { name: 'Language' }).click();
  await expect(
    page.getByRole('menuitemradio', { name: 'Español' })
  ).toBeVisible();
  await expectOnlyKnownViolations(page, 'language submenu');
});

test('project title dialog', async ({ page }) => {
  await openWelcomeDocument(page);
  await openProjectAction(page, /^New project/);
  await expect(page.getByRole('dialog', { name: 'New project' })).toBeVisible();
  await expectOnlyKnownViolations(page, 'project title dialog');
});

test('delete document dialog', async ({ page }) => {
  await openWelcomeDocument(page);
  await openDeleteChapterOne(page);
  await expectOnlyKnownViolations(page, 'delete document dialog');
});

test('delete project dialog', async ({ page }) => {
  await openWelcomeDocument(page);
  await openProjectAction(page, /^Delete/);
  await expect(
    page.getByRole('alertdialog', { name: /Untitled manuscript/ })
  ).toBeVisible();
  await expectOnlyKnownViolations(page, 'delete project dialog');
});

// WCAG 1.4.10. The plot's submenu is left out: the plot is view-only this narrow.
test('submenus stay on screen at 320 px wide', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openWelcomeDocument(page);
  await page.getByRole('button', { name: 'Show outline' }).click();

  const expectSubmenuOnScreen = async (name: string) => {
    await page.getByRole('menuitem', { name, exact: true }).press('ArrowRight');
    const submenu = page.getByRole('menu', { name, exact: true });
    await expect(submenu).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('ArrowLeft');
    await expect(submenu).toBeHidden();
  };

  await page.getByRole('treeitem', { name: 'Welcome Document' }).hover();
  await page
    .getByRole('button', { name: 'Actions for Welcome Document' })
    .click();
  for (const name of ['Set status', 'New inside', 'Move to…']) {
    await expectSubmenuOnScreen(name);
  }
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: /^Account:/ }).click();
  for (const name of ['Projects', 'Language']) {
    await expectSubmenuOnScreen(name);
  }
});

// These change the user's data, so each gets its own user. The rest share the
// setup project's, because the API rate-limits sign-ups.
test.describe('with a fresh user', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('empty project page', async ({ page, request }) => {
    const { creds } = await registerUser(request);
    await page.goto('/login');
    await page.getByLabel('Email').fill(creds.email);
    await page.getByLabel('Password').fill(creds.password);
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expectWelcomeDocument(page);

    const projectId = DOCUMENT_URL.exec(page.url())![1];
    const dialog = await openDeleteChapterOne(page);
    await dialog.getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByRole('treeitem')).toHaveCount(0);

    await page.goto(`/project/${projectId}`);
    await expect(
      page.getByRole('button', { name: 'Create Your First Document' })
    ).toBeVisible();
    await expectOnlyKnownViolations(page, 'empty project page');
  });

  test('plot page', async ({ page, request }) => {
    await signInAndStartPlot(page, request);
    await page.getByRole('button', { name: 'Add card' }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Edit card' });
    await dialog.getByLabel('Title').fill('The lamp goes dark');
    const created = graphqlOperation(page, 'CreatePlotCard');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await created;
    await expect(dialog).toBeHidden();
    await expect(
      page.getByRole('button', { name: 'The lamp goes dark' })
    ).toBeVisible();
    await expectOnlyKnownViolations(page, 'plot page');
  });

  test('plot card editor dialog', async ({ page, request }) => {
    await signInAndStartPlot(page, request);
    await page.getByRole('button', { name: 'Add card' }).first().click();
    await expect(page.getByRole('dialog', { name: 'Edit card' })).toBeVisible();
    await expectOnlyKnownViolations(page, 'plot card editor dialog');
  });
});
