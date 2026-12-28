import { describe, expect, it } from 'vitest';
import { pickLocale } from '@web/shared/lib/locale';

describe('pickLocale', () => {
  it.each([
    ['a saved choice over the browser', 'es-ES', ['en-GB'], 'es-ES'],
    ['the browser if the choice is unsupported', 'fr-FR', ['es-ES'], 'es-ES'],
    ['the browser if nothing is saved', null, ['es-ES', 'en-GB'], 'es-ES'],
    ['the browser for an old stored user', undefined, ['es-ES'], 'es-ES'],
    ['the same base language', null, ['es-MX'], 'es-ES'],
    ['a language without a region', null, ['es'], 'es-ES'],
    ['the second browser language', null, ['fr-FR', 'es-MX', 'en'], 'es-ES'],
    ['the order of the browser', null, ['es-MX', 'en-GB'], 'es-ES'],
    ['English if nothing matches', null, ['fr-FR', 'de'], 'en-GB'],
    ['English if the browser has no list', null, [], 'en-GB'],
  ])('uses %s', (_, saved, browser, expected) => {
    expect(pickLocale(saved, browser)).toBe(expected);
  });
});
