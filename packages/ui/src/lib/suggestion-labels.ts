import type { ParseKeys, TFunction } from 'i18next';
import { type TElement, KEYS } from 'platejs';

const BLOCK_LABELS = {
  [KEYS.audio]: 'editor.block.audio',
  [KEYS.blockquote]: 'editor.block.blockquote',
  [KEYS.callout]: 'editor.block.callout',
  [KEYS.codeBlock]: 'editor.block.codeBlock',
  [KEYS.column]: 'editor.block.column',
  [KEYS.equation]: 'editor.block.equation',
  [KEYS.file]: 'editor.block.file',
  [KEYS.h1]: 'editor.block.h1',
  [KEYS.h2]: 'editor.block.h2',
  [KEYS.h3]: 'editor.block.h3',
  [KEYS.h4]: 'editor.block.h4',
  [KEYS.h5]: 'editor.block.h5',
  [KEYS.h6]: 'editor.block.h6',
  [KEYS.hr]: 'editor.block.horizontalRule',
  [KEYS.img]: 'editor.block.image',
  [KEYS.mediaEmbed]: 'editor.block.media',
  [KEYS.p]: 'editor.block.paragraph',
  [KEYS.table]: 'editor.block.table',
  [KEYS.toc]: 'editor.block.tableOfContents',
  [KEYS.toggle]: 'editor.block.toggle',
  [KEYS.video]: 'editor.block.video',
} as const satisfies Record<string, ParseKeys>;

const LIST_LABELS = {
  [KEYS.listTodo]: 'editor.block.todoList',
  [KEYS.ol]: 'editor.block.orderedList',
  [KEYS.ul]: 'editor.block.list',
} as const satisfies Record<string, ParseKeys>;

const MARK_CHANGE_LABELS = {
  added: {
    [KEYS.bold]: 'suggestion.added.bold',
    [KEYS.code]: 'suggestion.added.code',
    [KEYS.color]: 'suggestion.added.color',
    [KEYS.fontSize]: 'suggestion.added.fontSize',
    [KEYS.highlight]: 'suggestion.added.highlight',
    [KEYS.italic]: 'suggestion.added.italic',
    [KEYS.kbd]: 'suggestion.added.kbd',
    [KEYS.strikethrough]: 'suggestion.added.strikethrough',
    [KEYS.sub]: 'suggestion.added.subscript',
    [KEYS.sup]: 'suggestion.added.superscript',
    [KEYS.underline]: 'suggestion.added.underline',
  },
  removed: {
    [KEYS.bold]: 'suggestion.removed.bold',
    [KEYS.code]: 'suggestion.removed.code',
    [KEYS.color]: 'suggestion.removed.color',
    [KEYS.fontSize]: 'suggestion.removed.fontSize',
    [KEYS.highlight]: 'suggestion.removed.highlight',
    [KEYS.italic]: 'suggestion.removed.italic',
    [KEYS.kbd]: 'suggestion.removed.kbd',
    [KEYS.strikethrough]: 'suggestion.removed.strikethrough',
    [KEYS.sub]: 'suggestion.removed.subscript',
    [KEYS.sup]: 'suggestion.removed.superscript',
    [KEYS.underline]: 'suggestion.removed.underline',
  },
} as const satisfies Record<string, Record<string, ParseKeys>>;

function lookup<T extends object>(labels: T, key: unknown) {
  return typeof key === 'string' && key in labels
    ? labels[key as keyof T]
    : undefined;
}

export function blockLabel(t: TFunction, node: TElement): string {
  const label =
    (node.type === KEYS.p && lookup(LIST_LABELS, node[KEYS.listType])) ||
    lookup(BLOCK_LABELS, node.type);
  return label ? t(label) : node.type;
}

export function markChangeLabel(
  t: TFunction,
  change: 'added' | 'removed',
  mark: string
): string {
  const label = lookup(MARK_CHANGE_LABELS[change], mark);
  if (label) return t(label);
  return change === 'removed' ? t('suggestion.removed.other', { mark }) : mark;
}
