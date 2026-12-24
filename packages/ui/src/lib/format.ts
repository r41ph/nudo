const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export interface Formatters {
  number: (value: number) => string;
  time: (date: Date) => string;
  dateTime: (date: Date) => string;
  /** How long ago, in short units; the date itself from two days on. */
  age: (date: Date, now?: Date) => string;
}

const baseOf = (tag: string) => tag.split('-')[0].toLowerCase();

// The interface language sets the words; the region of the reader's browser
// still decides things like day/month order. A tag with no region says nothing
// about that, so it doesn't count.
export function formatLocale(
  language: string,
  browserLanguages: readonly string[]
): string {
  return (
    browserLanguages.find(
      (tag) => tag.includes('-') && baseOf(tag) === baseOf(language)
    ) ?? language
  );
}

function createFormatters(locale: string): Formatters {
  const number = new Intl.NumberFormat(locale);
  const time = new Intl.DateTimeFormat(locale, { timeStyle: 'medium' });
  const dateTime = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const date = new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const unit = (name: 'minute' | 'hour' | 'day') =>
    new Intl.NumberFormat(locale, {
      style: 'unit',
      unit: name,
      unitDisplay: 'narrow',
    });
  const minutes = unit('minute');
  const hours = unit('hour');
  const days = unit('day');

  return {
    number: (value) => number.format(value),
    time: (value) => time.format(value),
    dateTime: (value) => dateTime.format(value),
    age: (value, now = new Date()) => {
      // The server's clock can be slightly ahead of this one.
      const elapsed = Math.max(0, now.getTime() - value.getTime());
      if (elapsed < HOUR_MS)
        return minutes.format(Math.floor(elapsed / MINUTE_MS));
      if (elapsed < DAY_MS) return hours.format(Math.floor(elapsed / HOUR_MS));
      if (elapsed < 2 * DAY_MS)
        return days.format(Math.floor(elapsed / DAY_MS));
      return date.format(value);
    },
  };
}

// Intl formatters are slow to build, and every outline row needs one.
const cache = new Map<string, Formatters>();

export function formattersFor(
  language: string,
  browserLanguages: readonly string[] = navigator.languages
): Formatters {
  const locale = formatLocale(language, browserLanguages);
  let formatters = cache.get(locale);
  if (!formatters) {
    formatters = createFormatters(locale);
    cache.set(locale, formatters);
  }
  return formatters;
}
