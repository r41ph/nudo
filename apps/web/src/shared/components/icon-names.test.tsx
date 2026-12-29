import { beforeEach, describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  DropdownMenu,
  DropdownMenuContent,
} from '@ui/components/ui/dropdown-menu';
import { AddNodeMenu } from '@web/features/outline/components/add-node-menu';
import { ToolbarPreview } from '@web/features/toolbar/components/toolbar-preview';
import { ToolbarToolsList } from '@web/features/toolbar/components/toolbar-tools-list';
import { StatusMenuItems } from '@web/shared/components/status-menu';
import { i18n } from '@web/shared/lib/i18n';
import { renderWithProviders } from '@web/test/test-utils';

// An icon that isn't marked decorative announces its name in the code, which
// is English in every language.
describe('icon names stay out of accessible names', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('es-ES');
  });

  it('in the add menu', async () => {
    renderWithProviders(
      <AddNodeMenu trigger={<button>Abrir</button>} onAdd={() => {}} />
    );

    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }));

    expect(
      await screen.findByRole('menuitem', { name: 'Documento' })
    ).toBeInTheDocument();
  });

  it('in the status menu, which names the selected status', () => {
    renderWithProviders(
      <DropdownMenu open>
        <DropdownMenuContent>
          <StatusMenuItems status="drafting" onChange={() => {}} />
        </DropdownMenuContent>
      </DropdownMenu>
    );

    expect(
      screen.getByRole('menuitem', { name: 'En borrador (seleccionado)' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('menuitem', { name: 'Terminado' })
    ).toBeInTheDocument();
  });

  it('in the toolbar dialog', () => {
    const { container } = renderWithProviders(
      <>
        <ToolbarPreview enabledTools={['fontSize', 'bold']} />
        <ToolbarToolsList
          tools={[{ name: 'bold', label: 'Negrita', enabled: true }]}
          onToggleTool={() => {}}
        />
      </>
    );

    expect(container.querySelectorAll('svg')).toHaveLength(4);
    expect(container.querySelectorAll('svg[aria-label]')).toHaveLength(0);
  });
});
