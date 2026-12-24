import type { Meta, StoryObj } from '@storybook/react-vite';
import { BeatHeader } from '@web/features/plot/components/board/beat-header';
import { PLOT_BEAT_COLUMN_WIDTH } from '@web/features/plot/constants/plot.constants';
import { pickMenuItem, openMenuException } from './helpers/menu';

const noop = () => {};

const openMenu: Story['play'] = async ({ canvas, userEvent }) => {
  await userEvent.click(
    canvas.getByRole('button', { name: 'Actions for Inciting incident' })
  );
};

const meta = {
  title: 'Plot/BeatHeader',
  component: BeatHeader,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div
        role="table"
        aria-label="Plot board"
        className="bg-background"
        style={{ width: PLOT_BEAT_COLUMN_WIDTH }}
      >
        <div role="row">
          <Story />
        </div>
      </div>
    ),
  ],
  args: {
    beat: { id: 'b1', name: 'Inciting incident', position: 0 },
    editable: true,
    hasCards: false,
    isFirst: false,
    isLast: false,
    onRename: noop,
    onMove: noop,
    onDelete: noop,
    dragType: null,
    isDropTarget: false,
  },
  argTypes: {
    beat: { control: 'object' },
  },
} satisfies Meta<typeof BeatHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const DropTarget: Story = {
  args: { isDropTarget: true },
};

export const ViewOnly: Story = {
  args: { editable: false },
};

export const MenuOpen: Story = {
  args: { isLast: true },
  parameters: openMenuException,
  play: openMenu,
};

export const MenuOpenWithCards: Story = {
  args: { hasCards: true },
  parameters: openMenuException,
  play: openMenu,
};

export const Renaming: Story = {
  play: async (context) => {
    await openMenu(context);
    await pickMenuItem(context.userEvent, 'Rename');
  },
};
