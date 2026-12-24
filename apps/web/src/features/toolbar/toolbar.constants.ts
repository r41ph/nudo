import type { ParseKeys } from 'i18next';

export const FONT_SIZE_TOOL_KEY = 'fontSize';

export const TOOLBAR_TOOLS = {
  [FONT_SIZE_TOOL_KEY]: 'toolbar.tools.fontSize',
  paragraph: 'toolbar.tools.paragraph',
  bold: 'toolbar.tools.bold',
  italic: 'toolbar.tools.italic',
  underline: 'toolbar.tools.underline',
  strikethrough: 'toolbar.tools.strikethrough',
  blockquote: 'toolbar.tools.blockquote',
  inlineCode: 'toolbar.tools.inlineCode',
  highlightColor: 'toolbar.tools.highlightColor',
  headings: 'toolbar.tools.headings',
  textAlignment: 'toolbar.tools.textAlignment',
  fontColor: 'toolbar.tools.fontColor',
  comments: 'toolbar.tools.comments',
  suggestions: 'toolbar.tools.suggestions',
} as const satisfies Record<string, ParseKeys>;
