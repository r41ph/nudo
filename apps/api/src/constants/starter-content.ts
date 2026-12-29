// What a new account starts with. It lives here and not in the web app's
// language files because the API creates it together with the account.
const STARTER_TEXT = {
  'en-GB': {
    projectTitle: 'Untitled manuscript',
    chapterTitle: 'Chapter One',
    documentTitle: 'Welcome Document',
    paragraphs: [
      'Your Story Starts Here',
      'Every great book begins with a single sentence. This is yours.',
      "Don't worry about getting it perfect — just start writing. Your words are saved automatically, so you can focus on what matters: telling your story.",
    ],
  },
  'es-ES': {
    projectTitle: 'Manuscrito sin título',
    chapterTitle: 'Capítulo uno',
    documentTitle: 'Documento de bienvenida',
    paragraphs: [
      'Tu historia comienza aquí',
      'Todo gran libro empieza con una sola frase. Esta podría ser la tuya.',
      'No te preocupes si no queda perfecto: empieza a escribir. Lo que escribas se guarda automáticamente, así que puedes centrarte en lo que importa: contar tu historia.',
    ],
  },
} as const;

export type StarterLocale = keyof typeof STARTER_TEXT;

export const DEFAULT_STARTER_LOCALE: StarterLocale = 'en-GB';

export function isStarterLocale(value: unknown): value is StarterLocale {
  return typeof value === 'string' && Object.hasOwn(STARTER_TEXT, value);
}

export function starterContent(locale: StarterLocale) {
  const { projectTitle, chapterTitle, documentTitle, paragraphs } =
    STARTER_TEXT[locale];
  const plainText = paragraphs.join(' ');
  return {
    projectTitle,
    chapterTitle,
    documentTitle,
    content: paragraphs.map((text) => ({ type: 'p', children: [{ text }] })),
    plainText,
    wordCount: plainText.split(/\s+/).length,
  };
}
