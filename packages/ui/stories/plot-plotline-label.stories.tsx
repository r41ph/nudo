import type { Meta, StoryObj } from '@storybook/react-vite';
import { within } from 'storybook/test';
import { PlotlineLabel } from '@web/features/plot/components/board/plotline-label';
import {
  PLOTLINE_COLORS,
  PLOTLINE_COLOR_LABELS,
  PLOT_LABEL_COLUMN_WIDTH,
} from '@web/features/plot/constants/plot.constants';
import { i18n } from '@web/shared/lib/i18n';
import { knownViolations } from './helpers/known-violations';
import {
  pickMenuItem,
  openMenuException,
  RADIX_HIDDEN_PAGE_RULE,
} from './helpers/menu';

const noop = () => {};

const openMenu: Story['play'] = async ({ canvas, userEvent }) => {
  await userEvent.click(
    canvas.getByRole('button', { name: 'Actions for The heist' })
  );
};

const meta = {
  title: 'Plot/PlotlineLabel',
  component: PlotlineLabel,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div
        role="table"
        aria-label="Plot board"
        className="bg-background"
        style={{ width: PLOT_LABEL_COLUMN_WIDTH }}
      >
        <Story />
      </div>
    ),
  ],
  render: (args) => (
    <div role="row">
      <PlotlineLabel {...args} />
    </div>
  ),
  args: {
    plotline: { id: 'p1', name: 'The heist', color: 'color6', position: 0 },
    cardCount: 0,
    editable: true,
    isFirst: false,
    isLast: false,
    onRename: noop,
    onColorChange: noop,
    onMove: noop,
    onDelete: noop,
    dragType: null,
    isDropTarget: false,
  },
  argTypes: {
    plotline: { control: 'object' },
  },
} satisfies Meta<typeof PlotlineLabel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const EachColour: Story = {
  render: (args) => (
    <>
      {PLOTLINE_COLORS.map((color, index) => (
        <div key={color} role="row">
          <PlotlineLabel
            {...args}
            plotline={{
              id: color,
              name: i18n.t(PLOTLINE_COLOR_LABELS[color]),
              color,
              position: index,
            }}
          />
        </div>
      ))}
    </>
  ),
};

export const LongName: Story = {
  args: {
    plotline: {
      id: 'p1',
      name: 'Mara and Teo argue about whether to leave Lisbon',
      color: 'color7',
      position: 0,
    },
  },
};

export const DropTarget: Story = {
  args: { isDropTarget: true },
};

export const ViewOnly: Story = {
  args: { editable: false },
};

export const MenuOpen: Story = {
  args: { isFirst: true },
  parameters: openMenuException,
  play: openMenu,
};

export const MenuOpenWithCards: Story = {
  args: { cardCount: 3 },
  parameters: openMenuException,
  play: openMenu,
};

export const ColourMenuOpen: Story = {
  parameters: {
    a11y: {
      config: {
        rules: [
          RADIX_HIDDEN_PAGE_RULE,
          ...knownViolations('color-contrast').a11y.config.rules,
        ],
      },
    },
  },
  play: async (context) => {
    await openMenu(context);
    // The menu portals to <body>, outside the canvas.
    await context.userEvent.click(
      await within(document.body).findByRole('menuitem', { name: 'Colour' })
    );
  },
};

export const Renaming: Story = {
  play: async (context) => {
    await openMenu(context);
    await pickMenuItem(context.userEvent, 'Rename');
  },
};
