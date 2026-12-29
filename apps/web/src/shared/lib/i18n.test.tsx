import { act, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

  describe('on load', () => {
    beforeEach(() => vi.resetModules());
    afterEach(() => vi.restoreAllMocks());

    it.each([
      ['the stored choice', 'es-ES', ['en-GB'], 'es-ES'],
      ['the browser, without a choice', null, ['es-MX'], 'es-ES'],
      ['the browser, for an old stored user', undefined, ['es-MX'], 'es-ES'],
    ])('starts in the language of %s', async (_, locale, browser, expected) => {
      vi.spyOn(navigator, 'languages', 'get').mockReturnValue(browser);
      localStorage.setItem('nudo_user', JSON.stringify({ id: 'u1', locale }));

      const loaded = await import('@web/shared/lib/i18n');

      expect(loaded.i18n.language).toBe(expected);
      expect(document.documentElement).toHaveAttribute('lang', expected);
    });
  });

  it('keeps the lang of the page in step', async () => {
    await i18n.changeLanguage('es-ES');
    expect(document.documentElement).toHaveAttribute('lang', 'es-ES');

    await i18n.changeLanguage('en-GB');
    expect(document.documentElement).toHaveAttribute('lang', 'en-GB');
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
