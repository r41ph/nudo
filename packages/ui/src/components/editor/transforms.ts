'use client';

import type { PlateEditor } from 'platejs/react';

import { type NodeEntry, type Path, type TElement, KEYS } from 'platejs';

const setList = (
  editor: PlateEditor,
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
  (editor: PlateEditor, type: string, entry: NodeEntry<TElement>) => void
> = {
  [KEYS.listTodo]: setList,
  [KEYS.ol]: setList,
  [KEYS.ul]: setList,
};

export const setBlockType = (
  editor: PlateEditor,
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

    // Blockquotes are containers since Plate 53: the lowest block inside one
    // is already a paragraph, so ¶ has to lift it out to mean "plain text".
    if (type === KEYS.p) {
      editor.tf.unwrapNodes({
        ...(entry ? { at: entry[1] } : {}),
        match: { type: editor.getType(KEYS.blockquote) },
        split: true,
      });
    }
  });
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
