import { describe, expect, it } from 'vitest';
import enGB from '@web/locales/en-GB.json';
import { i18n } from '@web/shared/lib/i18n';

type Messages = { [key: string]: string | Messages };

const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;

function flatten(messages: Messages, prefix = ''): Map<string, string> {
  return new Map(
    Object.entries(messages).flatMap(([key, value]) =>
      typeof value === 'string'
        ? [[prefix + key, value] as const]
        : [...flatten(value, `${prefix}${key}.`)]
    )
  );
}

function placeholders(text: string) {
  return [...text.matchAll(/{{\s*(\w+)\s*}}/g)]
    .map(([, name]) => name)
    .sort()
    .join();
}

// Only the forms that counts below 1000 use. Spanish has a separate one for
// whole millions, where i18next falls back to `_other`.
function pluralForms(locale: string) {
  const rules = new Intl.PluralRules(locale);
  return new Set(Array.from({ length: 1000 }, (_, n) => rules.select(n)));
}

function findProblems(
  reference: Messages,
  messages: Messages,
  locale: string
): string[] {
  const expected = new Map<string, string>();
  for (const [key, text] of flatten(reference)) {
    if (!PLURAL_SUFFIX.test(key)) {
      expected.set(key, text);
      continue;
    }
    for (const form of pluralForms(locale)) {
      expected.set(key.replace(PLURAL_SUFFIX, `_${form}`), text);
    }
  }

  const actual = flatten(messages);
  const problems = [...actual.keys()]
    .filter((key) => !expected.has(key))
    .map((key) => `extra: ${key}`);
  for (const [key, text] of expected) {
    const translation = actual.get(key);
    if (translation === undefined) problems.push(`missing: ${key}`);
    else if (!translation.trim()) problems.push(`empty: ${key}`);
    else if (placeholders(translation) !== placeholders(text))
      problems.push(`placeholders: ${key}`);
  }
  return problems;
}

describe('findProblems', () => {
  const reference = {
    menu: { open: 'Open {{name}}' },
    cards_one: '{{count}} card',
    cards_other: '{{count}} cards',
  };
  const spanish = {
    menu: { open: 'Abrir {{name}}' },
    cards_one: '{{count}} tarjeta',
    cards_other: '{{count}} tarjetas',
  };

  it.each([
    ['a complete file', spanish, []],
    ['a missing key', { ...spanish, menu: {} }, ['missing: menu.open']],
    ['an extra key', { ...spanish, close: 'Cerrar' }, ['extra: close']],
    [
      'a different placeholder',
      { ...spanish, menu: { open: 'Abrir {{title}}' } },
      ['placeholders: menu.open'],
    ],
    [
      'an empty value',
      { ...spanish, menu: { open: ' ' } },
      ['empty: menu.open'],
    ],
    [
      'a missing plural form',
      {
        menu: spanish.menu,
        cards_other: spanish.cards_other,
      },
      ['missing: cards_one'],
    ],
  ])('reports %s', (_, messages, problems) => {
    expect(findProblems(reference, messages, 'es-ES')).toEqual(problems);
  });

  it('asks for the plural forms of the language, not the English ones', () => {
    expect(findProblems(reference, spanish, 'pl-PL')).toEqual([
      'extra: cards_other',
      'missing: cards_many',
      'missing: cards_few',
    ]);
  });
});

describe('language files', () => {
  const files = Object.entries(
    import.meta.glob<Messages>('./*.json', { eager: true, import: 'default' })
  ).map(([path, messages]) => ({
    locale: path.replace(/^\.\/|\.json$/g, ''),
    messages,
  }));

  it('includes English and Spanish', () => {
    expect(files.map((file) => file.locale)).toEqual(['en-GB', 'es-ES']);
  });

  it.each(files)('$locale matches en-GB', ({ locale, messages }) => {
    expect(findProblems(enGB, messages, locale)).toEqual([]);
  });

  it.each(files)('$locale is loaded', ({ locale, messages }) => {
    expect(i18n.getResourceBundle(locale, 'translation')).toEqual(messages);
  });
});
