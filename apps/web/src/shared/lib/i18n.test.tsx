import { act, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@ui/components/ui/dialog';
import { i18n } from '@web/shared/lib/i18n';
import { renderWithProviders } from '@web/test/test-utils';

describe('i18n', () => {
  it('has its strings as soon as the module is imported', () => {
    expect(i18n.language).toBe('en-GB');
    expect(i18n.t('common.close')).toBe('Close');
  });

  // Fails if packages/ui resolves its own copy of react-i18next.
  it('translates packages/ui components, and updates them in place', async () => {
    i18n.addResourceBundle('fr-FR', 'translation', {
      common: { close: 'Fermer' },
    });
    renderWithProviders(
      <Dialog open>
        <DialogContent>
          <DialogTitle>Title</DialogTitle>
          <DialogDescription>Description</DialogDescription>
        </DialogContent>
      </Dialog>
    );
    const button = screen.getByRole('button', { name: 'Close' });

    await act(() => i18n.changeLanguage('fr-FR'));

    expect(button).toHaveAccessibleName('Fermer');
    expect(button).toBeInTheDocument();
  });

  it('is back in English after a test that changed the language', () => {
    expect(i18n.language).toBe('en-GB');
  });

  it('fails a test that leaves a placeholder without its value', () => {
    i18n.addResourceBundle('fr-FR', 'translation', {
      common: { close: 'Fermer {{name}}' },
    });
    expect(() => i18n.t('common.close', { lng: 'fr-FR' })).toThrow('name');
  });
});
