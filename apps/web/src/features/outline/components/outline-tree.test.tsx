import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@web/test/test-utils';
import { OutlineTree } from '@web/features/outline/components/outline-tree';
import type { NodeKind, OutlineNode } from '@web/shared/types/outline.types';

const node = (
  id: string,
  parentId: string | null,
  position: number,
  kind: NodeKind = 'document'
): OutlineNode => ({
  id,
  title: id,
  parentId,
  position,
  kind,
  status: null,
  wordCount: 0,
  pov: '',
});

const NODES = [
  node('One', null, 0),
  node('Two', null, 1),
  node('Folder', null, 2, 'folder'),
  node('Inside', 'Folder', 0),
];

const WITH_SEPARATORS = [
  node('One', null, 0),
  node('Part A', null, 1, 'separator'),
  node('Hidden 1', null, 2),
  node('Hidden 2', null, 3),
  node('Part B', null, 4, 'separator'),
  node('Last', null, 5),
];

function renderTree(nodes: OutlineNode[]) {
  const callbacks = {
    onOpenNode: vi.fn(),
    onRenameNode: vi.fn(),
    onDeleteNode: vi.fn(),
    onAddChild: vi.fn(),
    onSetStatus: vi.fn(),
    onOpenDetails: vi.fn(),
    onMoveNode: vi.fn(),
  };
  renderWithProviders(<OutlineTree nodes={nodes} callbacks={callbacks} />);
  return { user: userEvent.setup(), callbacks };
}

const row = (name: string) =>
  screen.getByRole('treeitem', { name: new RegExp(`^${name}( 0 words)?$`) });
const rowNames = () =>
  screen
    .getAllByRole('treeitem')
    .map((el) => el.getAttribute('aria-label')?.replace(' 0 words', ''));
const positions = (...ids: string[]) =>
  ids.map((id, position) => ({ id, position }));

async function focusRow(
  user: ReturnType<typeof userEvent.setup>,
  name: string
) {
  await user.tab();
  for (let i = 0; i < 10 && document.activeElement !== row(name); i++) {
    const before = document.activeElement;
    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(document.activeElement).not.toBe(before));
  }
  expect(row(name)).toHaveFocus();
}

async function chooseFromMenu(
  user: ReturnType<typeof userEvent.setup>,
  name: string,
  item: string
) {
  await user.click(screen.getByRole('button', { name: `Actions for ${name}` }));
  await user.click(await screen.findByRole('menuitem', { name: item }));
}

const START_MOVE = '{Control>}{Shift>}d{/Shift}{/Control}';

beforeEach(() => {
  // jsdom doesn't implement it; the tree scrolls to its drop target.
  Element.prototype.scrollIntoView = vi.fn();
});

describe('OutlineTree — opening rows by keyboard', () => {
  it.each(['Two', 'Folder'])('opens %s on Enter', async (name) => {
    const { user, callbacks } = renderTree(NODES);
    await focusRow(user, name);

    await user.keyboard('{Enter}');

    expect(callbacks.onOpenNode).toHaveBeenCalledExactlyOnceWith(name);
  });

  it('folds and unfolds a separator on Enter', async () => {
    const { user, callbacks } = renderTree(WITH_SEPARATORS);
    await focusRow(user, 'Part A');
    expect(row('Part A')).toHaveAttribute('aria-expanded', 'true');

    await user.keyboard('{Enter}');
    expect(rowNames()).toEqual(['One', 'Part A', 'Part B', 'Last']);
    expect(row('Part A')).toHaveAttribute('aria-expanded', 'false');

    await user.keyboard('{Enter}');
    expect(rowNames()).toHaveLength(6);
    expect(callbacks.onOpenNode).not.toHaveBeenCalled();
  });

  it('skips folded rows when moving focus', async () => {
    const { user } = renderTree(WITH_SEPARATORS);
    await focusRow(user, 'Part A');
    await user.keyboard('{Enter}{ArrowDown}');

    await waitFor(() => expect(row('Part B')).toHaveFocus());
  });

  it('stays reachable with Tab after the focused row is folded away', async () => {
    const { user } = renderTree(WITH_SEPARATORS);
    await user.click(row('Hidden 1'));
    await user.click(screen.getAllByRole('button', { name: 'Fold' })[0]);

    await waitFor(() =>
      expect(
        screen.getAllByRole('treeitem').filter((el) => el.tabIndex === 0)
      ).toHaveLength(1)
    );
  });

  it('leaves keys pressed on a button inside the row to that button', async () => {
    const { user, callbacks } = renderTree(NODES);
    screen.getByRole('button', { name: 'Actions for One' }).focus();

    await user.keyboard('{Enter}');

    expect(await screen.findByRole('menu')).toBeInTheDocument();
    expect(callbacks.onOpenNode).not.toHaveBeenCalled();
  });
});

describe('OutlineTree — moving rows by keyboard', () => {
  it('drops the row where the arrow keys put it, without opening it', async () => {
    const { user, callbacks } = renderTree(NODES);
    await focusRow(user, 'Two');

    // Up from its own slot: onto One, then above it.
    await user.keyboard(START_MOVE);
    expect(screen.getByRole('status')).toHaveTextContent(/^Moving Two/);
    await user.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}');
    expect(screen.getByRole('status')).toHaveTextContent(
      'Position 1 of 3 in Draft'
    );
    await user.keyboard('{Enter}');

    await waitFor(() =>
      expect(callbacks.onMoveNode).toHaveBeenCalledExactlyOnceWith(
        'Two',
        null,
        positions('Two', 'One', 'Folder')
      )
    );
    expect(rowNames()).toEqual(['Two', 'One', 'Folder']);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Two moved to position 1 of 3'
    );
    expect(callbacks.onOpenNode).not.toHaveBeenCalled();
    await waitFor(() => expect(row('Two')).toHaveFocus());
  });

  it('shows the row inside a collapsed folder it was dropped into', async () => {
    const { user, callbacks } = renderTree(NODES);
    await focusRow(user, 'Two');

    await user.keyboard(START_MOVE);
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('status')).toHaveTextContent('Inside Folder');
    await user.keyboard('{Enter}');

    await waitFor(() =>
      expect(callbacks.onMoveNode).toHaveBeenCalledWith(
        'Two',
        'Folder',
        positions('Inside', 'Two')
      )
    );
    await waitFor(() => expect(row('Two')).toHaveFocus());
  });

  it('cancels on Escape and keeps focus on the row', async () => {
    const { user, callbacks } = renderTree(NODES);
    await focusRow(user, 'Two');

    await user.keyboard(START_MOVE);
    await user.keyboard('{ArrowUp}{Escape}');

    expect(screen.getByRole('status')).toHaveTextContent('Move cancelled');
    expect(callbacks.onMoveNode).not.toHaveBeenCalled();
    expect(row('Two')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(row('Folder')).toHaveFocus());
  });

  it('cancels when focus leaves the row', async () => {
    const { user, callbacks } = renderTree(NODES);
    await focusRow(user, 'Two');
    await user.keyboard(START_MOVE);

    await user.tab();

    expect(screen.getByRole('status')).toHaveTextContent('Move cancelled');
    expect(callbacks.onMoveNode).not.toHaveBeenCalled();
  });
});

describe('OutlineTree — moving rows from the menu', () => {
  it('moves a row up one place and focuses it', async () => {
    const { user, callbacks } = renderTree(NODES);

    await chooseFromMenu(user, 'Two', 'Move up');

    await waitFor(() =>
      expect(callbacks.onMoveNode).toHaveBeenCalledWith(
        'Two',
        null,
        positions('Two', 'One', 'Folder')
      )
    );
    expect(rowNames()).toEqual(['Two', 'One', 'Folder']);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Two moved to position 1 of 3'
    );
    await waitFor(() => expect(row('Two')).toHaveFocus());
  });

  it('moves a separator down', async () => {
    const { user, callbacks } = renderTree(WITH_SEPARATORS);

    await chooseFromMenu(user, 'Part B', 'Move down');

    await waitFor(() =>
      expect(callbacks.onMoveNode).toHaveBeenCalledWith(
        'Part B',
        null,
        positions('One', 'Part A', 'Hidden 1', 'Hidden 2', 'Last', 'Part B')
      )
    );
  });

  it('disables the move that has nowhere to go', async () => {
    const { user } = renderTree(NODES);

    await user.click(screen.getByRole('button', { name: 'Actions for One' }));

    expect(
      await screen.findByRole('menuitem', { name: 'Move up' })
    ).toHaveAttribute('aria-disabled', 'true');
    expect(
      screen.getByRole('menuitem', { name: 'Move down' })
    ).not.toHaveAttribute('aria-disabled');
  });

  it('keeps folded rows in the order and unfolds the run a row moves into', async () => {
    const { user, callbacks } = renderTree(WITH_SEPARATORS);
    await user.click(row('Part A'));
    expect(rowNames()).toEqual(['One', 'Part A', 'Part B', 'Last']);

    await chooseFromMenu(user, 'One', 'Move down');

    const order = ['Part A', 'One', 'Hidden 1', 'Hidden 2', 'Part B', 'Last'];
    await waitFor(() =>
      expect(callbacks.onMoveNode).toHaveBeenCalledWith(
        'One',
        null,
        positions(...order)
      )
    );
    expect(rowNames()).toEqual(order);
  });
});

describe('OutlineTree — moving rows to a folder from the menu', () => {
  const NESTED = [
    node('Outer', null, 0, 'folder'),
    node('Middle', 'Outer', 0, 'folder'),
    node('Deep', 'Middle', 0),
    node('Part A', null, 1, 'separator'),
    node('Other', null, 2, 'folder'),
    node('Loose', null, 3),
  ];

  // By keyboard: elements have no size in jsdom, so Radix closes a submenu as
  // soon as the pointer leaves its trigger. The e2e reorder test uses the mouse.
  async function moveTo(
    user: ReturnType<typeof userEvent.setup>,
    name: string,
    destination: string
  ) {
    screen.getByRole('button', { name: `Actions for ${name}` }).focus();
    await user.keyboard('{Enter}');
    await screen.findByRole('menu');
    await user.keyboard('move to{ArrowRight}');
    const menu = await screen.findByRole('menu', { name: 'Move to…' });
    const target = within(menu).getByRole('menuitem', { name: destination });
    for (let i = 0; i < 10 && document.activeElement !== target; i++) {
      const before = document.activeElement;
      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(document.activeElement).not.toBe(before));
    }
    await user.keyboard('{Enter}');
  }

  it('moves the row to the end of a folder inside collapsed ones and focuses it', async () => {
    const { user, callbacks } = renderTree(NESTED);
    // Focused first, so the row the tree tracks is the one that disappears.
    await focusRow(user, 'Loose');

    await moveTo(user, 'Loose', 'Middle, in Outer');

    await waitFor(() =>
      expect(callbacks.onMoveNode).toHaveBeenCalledExactlyOnceWith(
        'Loose',
        'Middle',
        positions('Deep', 'Loose')
      )
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      'Loose moved to position 2 of 2 in Middle'
    );
    await waitFor(() => expect(row('Loose')).toHaveFocus());
    expect(rowNames()).toEqual([
      'Outer',
      'Middle',
      'Deep',
      'Loose',
      'Part A',
      'Other',
    ]);
  });

  it('moves a row out of its folder to the top level', async () => {
    const { user, callbacks } = renderTree(NODES);
    await user.click(screen.getByRole('button', { name: 'Expand' }));

    await moveTo(user, 'Inside', 'Draft');

    await waitFor(() =>
      expect(callbacks.onMoveNode).toHaveBeenCalledWith(
        'Inside',
        null,
        positions('One', 'Two', 'Folder', 'Inside')
      )
    );
    await waitFor(() => expect(row('Inside')).toHaveFocus());
  });

  it('unfolds the run that hides the destination', async () => {
    const { user } = renderTree([
      node('Loose', null, 0),
      node('Part A', null, 1, 'separator'),
      node('Other', null, 2, 'folder'),
    ]);
    await user.click(row('Part A'));
    expect(rowNames()).toEqual(['Loose', 'Part A']);

    await moveTo(user, 'Loose', 'Other');

    await waitFor(() => expect(row('Loose')).toHaveFocus());
    expect(rowNames()).toEqual(['Part A', 'Other', 'Loose']);
  });

  it('disables the submenu when there is nowhere to move', async () => {
    const { user } = renderTree([node('One', null, 0)]);

    await user.click(screen.getByRole('button', { name: 'Actions for One' }));

    expect(
      await screen.findByRole('menuitem', { name: 'Move to…' })
    ).toHaveAttribute('aria-disabled', 'true');
  });
});
