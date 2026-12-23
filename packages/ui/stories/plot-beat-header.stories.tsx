import type { Meta, StoryObj } from '@storybook/react-vite';
import { BeatHeader } from '@web/features/plot/components/board/beat-header';
import { PLOT_BEAT_COLUMN_WIDTH } from '@web/features/plot/constants/plot.constants';
import { knownViolations } from './helpers/known-violations';
import { pickMenuItem } from './helpers/menu';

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
      <div className="bg-background" style={{ width: PLOT_BEAT_COLUMN_WIDTH }}>
        <Story />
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

export const Default: Story = {
  parameters: knownViolations('aria-required-parent'),
};

export const DropTarget: Story = {
  args: { isDropTarget: true },
  parameters: knownViolations('aria-required-parent'),
};

export const ViewOnly: Story = {
  args: { editable: false },
  parameters: knownViolations('aria-required-parent'),
};

export const MenuOpen: Story = {
  args: { isLast: true },
  parameters: knownViolations('aria-hidden-focus'),
  play: openMenu,
};

export const MenuOpenWithCards: Story = {
  args: { hasCards: true },
  parameters: knownViolations('aria-hidden-focus'),
  play: openMenu,
};

export const Renaming: Story = {
  parameters: knownViolations('aria-required-parent'),
  play: async (context) => {
    await openMenu(context);
    await pickMenuItem(context.userEvent, 'Rename');
  },
};
