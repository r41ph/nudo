import type { Meta, StoryObj } from '@storybook/react-vite';
import { within } from 'storybook/test';
import { Button } from '@ui/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@ui/components/ui/dropdown-menu';
import { LanguageSubmenuView } from '@web/features/language/components/language-submenu';
import { ACCOUNT_MENU_ITEM } from '@web/features/sidebar/sidebar.constants';
import { openMenuException } from './helpers/menu';

const meta = {
  title: 'Language/LanguageSubmenu',
  component: LanguageSubmenuView,
  parameters: { layout: 'centered', ...openMenuException },
  args: {
    choice: null,
    onSelect: () => {},
    itemClassName: ACCOUNT_MENU_ITEM,
  },
  render: (args) => (
    <div className="h-80 w-[560px]">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">Account</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          className="w-[259px] rounded-xl border-border bg-popover p-1.5"
        >
          <LanguageSubmenuView {...args} />
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Account' }));
    // The menu portals to <body>, outside the canvas.
    const body = within(document.body);
    (await body.findByRole('menuitem')).focus();
    await userEvent.keyboard('{ArrowRight}');
    await body.findByRole('menuitemradio', { name: 'Español' });
  },
} satisfies Meta<typeof LanguageSubmenuView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InEnglish: Story = {
  globals: { locale: 'en-GB' },
};

export const InSpanish: Story = {
  args: { choice: 'es-ES' },
  globals: { locale: 'es-ES' },
};
