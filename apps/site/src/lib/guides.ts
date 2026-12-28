import { getCollection } from 'astro:content';
import { GUIDE_GROUPS } from '@site/lib/guide-groups';
import { LOCALES, type Locale } from '@site/i18n';

/** A language's guides, in sidebar order. */
export async function getGuides(locale: Locale) {
  const prefix = `${locale}/docs/`;
  const entries = await getCollection('guides');

  // The language menu links every page to its translation.
  const ids = new Set(entries.map(({ id }) => id));
  for (const id of ids) {
    const slug = id.slice(id.indexOf('/'));
    const missing = LOCALES.find((other) => !ids.has(`${other}${slug}`));
    if (missing) throw new Error(`"${id}" has no "${missing}" version`);
  }

  return entries
    .filter(({ id }) => id.startsWith(prefix))
    .map((entry) => {
      const slug = entry.id.slice(prefix.length);
      return { ...entry.data, slug, path: `/docs/${slug}`, body: entry.body! };
    })
    .sort(
      (a, b) =>
        GUIDE_GROUPS.indexOf(a.group) - GUIDE_GROUPS.indexOf(b.group) ||
        a.order - b.order
    );
}

export type Guide = Awaited<ReturnType<typeof getGuides>>[number];
