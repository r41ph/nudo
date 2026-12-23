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
