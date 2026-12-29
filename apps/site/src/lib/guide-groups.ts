/** In sidebar order. Their names are in the i18n files. */
export const GUIDE_GROUPS = [
  'start',
  'write',
  'plan',
  'inDevelopment',
] as const;

export type GuideGroup = (typeof GUIDE_GROUPS)[number];
