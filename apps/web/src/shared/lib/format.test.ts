import { describe, expect, it } from 'vitest';
import { formatLocale, formattersFor } from '@ui/lib/format';

const at = (time: string) => new Date(`2026-12-04T${time}`);
const NOW = at('12:00:00');

describe('formatLocale', () => {
  it.each([
    ['en-GB', ['en-US', 'en'], 'en-US'],
    ['es-ES', ['es-MX', 'en-US'], 'es-MX'],
    ['es-ES', ['en-US', 'es-MX'], 'es-MX'],
    ['en-GB', ['fr-FR'], 'en-GB'],
    // A bare "en" would mean US formats, which this browser never asked for.
    ['en-GB', ['en'], 'en-GB'],
  ])('%s interface in a %j browser uses %s', (language, browser, expected) => {
    expect(formatLocale(language, browser)).toBe(expected);
  });
});

describe('formatters', () => {
  it.each([
    [1234, '1234'],
    [12345, '12.345'],
  ])('groups %i the way Spanish does', (value, expected) => {
    expect(formattersFor('es-ES', []).number(value)).toBe(expected);
  });

  it('orders the date by region, not by language', () => {
    const old = new Date('2026-11-20T12:00:00');
    const age = (browser: string[]) =>
      formattersFor('en-GB', browser).age(old, NOW);

    expect(age(['en-US'])).toBe('11/20/2026');
    expect(age(['en-GB'])).toBe('20/11/2026');
  });

  it.each([
    ['11:59:30', '0m'],
    ['11:01:00', '59m'],
    ['11:00:00', '1h'],
    // A server clock slightly ahead of this one.
    ['12:00:30', '0m'],
  ])('shows a comment from %s as %s', (time, expected) => {
    expect(formattersFor('en-GB', []).age(at(time), NOW)).toBe(expected);
  });

  it.each([
    ['2026-12-03T12:00:01', '23h'],
    ['2026-12-03T12:00:00', '1d'],
    ['2026-12-02T12:00:01', '1d'],
    ['2026-12-02T12:00:00', '02/12/2026'],
  ])('shows a comment from %s as %s', (date, expected) => {
    expect(formattersFor('en-GB', []).age(new Date(date), NOW)).toBe(expected);
  });

  it('formats a time with seconds, and a date with its time', () => {
    const format = formattersFor('en-GB', []);
    expect(format.time(at('09:05:03'))).toBe('09:05:03');
    expect(format.dateTime(at('09:05:03'))).toBe('4 Dec 2026, 09:05');
  });
});
