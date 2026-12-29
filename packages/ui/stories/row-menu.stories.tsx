import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { RowMenu } from '@web/features/outline/components/row-menu';
import { openMenuException } from './helpers/menu';

const noop = () => {};

const meta = {
  title: 'Outline/RowMenu',
  component: RowMenu,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      // The trigger only reveals on row hover, so it needs a stand-in `group/row`.
      <div className="group/row flex w-[280px] items-center gap-2 rounded-lg bg-sidebar px-2 py-1">
        <span className="flex-1 text-[13.5px] text-prose">
          Welcome Document
        </span>
        <span className="text-[11.5px] tabular-nums text-muted-foreground">
          43
        </span>
        <Story />
      </div>
    ),
  ],
  args: {
    title: 'Welcome Document',
    kind: 'document',
    status: null,
    isFirst: false,
    isLast: false,
    onRename: noop,
    onOpenDetails: noop,
    onSetStatus: noop,
    onAddChild: noop,
    onMove: noop,
    onMoveTo: noop,
    getMoveDestinations: () => [
      { id: 'root', title: null, depth: 0, parentTitle: null },
      { id: 'p1', title: 'Part One', depth: 1, parentTitle: null },
      { id: 'c1', title: 'Interlude', depth: 2, parentTitle: 'Part One' },
      {
        id: 'c2',
        title: 'What the harbourmaster saw that night',
        depth: 3,
        parentTitle: 'Interlude',
      },
      { id: 'p2', title: 'Part Two', depth: 1, parentTitle: null },
    ],
    onDelete: noop,
  },
} satisfies Meta<typeof RowMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DocumentRow: Story = {};

export const FolderRow: Story = {
  args: { title: 'Chapter One' },
};

export const WithStatusSet: Story = {
  args: { title: 'Chapter One', status: 'drafting' },
};

export const MenuOpen: Story = {
  parameters: openMenuException,
  args: { title: 'Chapter One' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Actions for Chapter One' })
    );
  },
};

export const FirstRowMenuOpen: Story = {
  ...MenuOpen,
  args: { title: 'Chapter One', isFirst: true },
};

export const SeparatorMenuOpen: Story = {
  ...MenuOpen,
  args: { title: 'Chapter One', kind: 'separator' },
};

const openMoveTo: Story['play'] = async (context) => {
  await MenuOpen.play?.(context);
  const body = within(document.body);
  await context.userEvent.click(
    await body.findByRole('menuitem', { name: 'Move to…' })
  );
  const submenu = await body.findByRole('menu', { name: 'Move to…' });
  // It starts its fade-in at opacity 0, which counts as not visible.
  await waitFor(() => expect(submenu).toBeVisible());
};

export const MoveToOpen: Story = {
  ...MenuOpen,
  play: openMoveTo,
};

export const MoveToManyFolders: Story = {
  ...MenuOpen,
  args: {
    title: 'Chapter One',
    getMoveDestinations: () =>
      Array.from({ length: 40 }, (_, i) => ({
        id: `f${i}`,
        title: `Chapter ${i + 1}`,
        depth: 1,
        parentTitle: null,
      })),
  },
  play: openMoveTo,
};

export const NowhereToMove: Story = {
  ...MenuOpen,
  args: {
    title: 'Chapter One',
    isFirst: true,
    isLast: true,
    getMoveDestinations: () => [],
  },
};
