'use client';

import {
  type NodeEntry,
  type Path,
  type SlateEditor,
  type TElement,
  KEYS,
} from 'platejs';

const setList = (
  editor: SlateEditor,
  type: string,
  entry: NodeEntry<TElement>
) => {
  editor.tf.setNodes(
    editor.api.create.block({
      indent: 1,
      listStyleType: type,
    }),
    {
      at: entry[1],
    }
  );
};

const setBlockMap: Record<
  string,
  (editor: SlateEditor, type: string, entry: NodeEntry<TElement>) => void
> = {
  [KEYS.listTodo]: setList,
  [KEYS.ol]: setList,
  [KEYS.ul]: setList,
};

export const setBlockType = (
  editor: SlateEditor,
  type: string,
  { at }: { at?: Path } = {}
) => {
  editor.tf.withoutNormalizing(() => {
    const setEntry = (entry: NodeEntry<TElement>) => {
      const [node, path] = entry;

      if (node[KEYS.listType]) {
        editor.tf.unsetNodes([KEYS.listType, 'indent'], { at: path });
      }
      if (type in setBlockMap) {
        return setBlockMap[type](editor, type, entry);
      }
      if (node.type !== type) {
        editor.tf.setNodes({ type }, { at: path });
      }
    };

    const entry = at ? editor.api.node<TElement>(at) : undefined;

    if (entry) {
      setEntry(entry);
    } else {
      editor.api.blocks({ mode: 'lowest' }).forEach(setEntry);
    }

    // Blockquotes are containers since Plate 53, so turning a quoted line into
    // text or a heading means lifting it out, as it did when quotes were flat.
    if (type !== KEYS.blockquote) {
      liftOutOfBlockquote(editor, entry?.[1]);
    }
  });
};

// `split` lifts only the selected blocks, leaving the rest of the quote, and
// `all` clears nested quotes too (pasted HTML can create them).
const liftOutOfBlockquote = (editor: SlateEditor, at?: Path) => {
  editor.tf.unwrapNodes({
    ...(at ? { at } : {}),
    match: { type: editor.getType(KEYS.blockquote) },
    mode: 'all',
    split: true,
  });
};

const isInBlockquote = (editor: SlateEditor) =>
  editor.api.some({ match: { type: editor.getType(KEYS.blockquote) } });

// Plate's own toggle unwraps the whole quote when turning it off; this keeps
// the Quote button consistent with ¶, which lifts only the selected blocks.
export const toggleBlockquote = (editor: SlateEditor) => {
  if (isInBlockquote(editor)) {
    liftOutOfBlockquote(editor);
  } else {
    editor.tf.toggleBlock(editor.getType(KEYS.blockquote), { wrap: true });
  }
};

// For the block shortcuts, whose Plate default (`toggleBlock`) only retypes
// the block inside a quote and never leaves it.
export const toggleBlockType = (editor: SlateEditor, type: string) => {
  const isActive =
    type !== KEYS.p &&
    editor.api.some({ match: { type: editor.getType(type) }, mode: 'lowest' });

  setBlockType(editor, isActive ? KEYS.p : type);
};

export const getBlockType = (block: TElement) => {
  if (block[KEYS.listType]) {
    if (block[KEYS.listType] === KEYS.ol) {
      return KEYS.ol;
    }
    if (block[KEYS.listType] === KEYS.listTodo) {
      return KEYS.listTodo;
    }
    return KEYS.ul;
  }

  return block.type;
};
