import { expect, waitFor, within } from 'storybook/test';

// Storybook pauses CSS animations in test runs, so a closing Radix menu never
// gets its animationend: it stays mounted and keeps the page aria-hidden, and
// axe would scan that instead of the story's real state.
export async function pickMenuItem(
  userEvent: { click: (element: Element) => Promise<void> },
  name: string
) {
  const body = within(document.body);
  await userEvent.click(await body.findByRole('menuitem', { name }));
  await waitFor(() => {
    const menu = body.queryByRole('menu');
    menu?.getAnimations().forEach((animation) => animation.finish());
    expect(menu).toBeNull();
  });
}

// Accepted exception, see .claude/rules/accessibility.md. Skips the page
// Radix hides, contents included, so cover those in a story with the menu closed.
export const RADIX_HIDDEN_PAGE_RULE = {
  id: 'aria-hidden-focus',
  selector: '[aria-hidden="true"]:not([data-aria-hidden])',
};

export const openMenuException = {
  a11y: { config: { rules: [RADIX_HIDDEN_PAGE_RULE] } },
};
