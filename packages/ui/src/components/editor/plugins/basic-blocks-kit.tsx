'use client';

import {
  BlockquotePlugin,
  H1Plugin,
  H2Plugin,
  H3Plugin,
  H4Plugin,
  H5Plugin,
  H6Plugin,
  HorizontalRulePlugin,
} from '@platejs/basic-nodes/react';
import { KEYS } from 'platejs';
import { ParagraphPlugin } from 'platejs/react';

import { BlockquoteElement } from '@ui/components/ui/blockquote-node';
import {
  H1Element,
  H2Element,
  H3Element,
  H4Element,
  H5Element,
  H6Element,
} from '@ui/components/ui/heading-node';
import { HrElement } from '@ui/components/ui/hr-node';
import { ParagraphElement } from '@ui/components/ui/paragraph-node';
import {
  toggleBlockquote,
  toggleBlockType,
} from '@ui/components/editor/transforms';

// The shortcuts run the same transforms as the toolbar buttons: Plate's
// defaults (`toggleBlock`) don't take a block out of a quote.
const headingShortcut = (type: string, keys: string) => ({
  toggle: {
    keys,
    preventDefault: true,
    handler: ({ editor }: { editor: Parameters<typeof toggleBlockType>[0] }) =>
      toggleBlockType(editor, type),
  },
});

const headingRules = { break: { empty: 'reset' as const } };

export const BasicBlocksKit = [
  // A function so it resolves after Plate's own shortcut, which is also one.
  ParagraphPlugin.withComponent(ParagraphElement).extend(() => ({
    shortcuts: {
      toggleParagraph: {
        keys: ['mod+alt+0', 'mod+shift+0'],
        preventDefault: true,
        handler: ({ editor }) => toggleBlockType(editor, KEYS.p),
      },
    },
  })),
  H1Plugin.configure({
    node: { component: H1Element },
    rules: headingRules,
  }).extend({ shortcuts: headingShortcut(KEYS.h1, 'mod+alt+1') }),
  H2Plugin.configure({
    node: { component: H2Element },
    rules: headingRules,
  }).extend({ shortcuts: headingShortcut(KEYS.h2, 'mod+alt+2') }),
  H3Plugin.configure({
    node: { component: H3Element },
    rules: headingRules,
  }).extend({ shortcuts: headingShortcut(KEYS.h3, 'mod+alt+3') }),
  H4Plugin.configure({
    node: { component: H4Element },
    rules: headingRules,
  }).extend({ shortcuts: headingShortcut(KEYS.h4, 'mod+alt+4') }),
  H5Plugin.configure({
    node: { component: H5Element },
    rules: headingRules,
  }).extend({ shortcuts: headingShortcut(KEYS.h5, 'mod+alt+5') }),
  H6Plugin.configure({
    node: { component: H6Element },
    rules: headingRules,
  }).extend({ shortcuts: headingShortcut(KEYS.h6, 'mod+alt+6') }),
  BlockquotePlugin.configure({
    node: { component: BlockquoteElement },
  }).extend({
    shortcuts: {
      toggle: {
        keys: 'mod+shift+period',
        preventDefault: true,
        handler: ({ editor }) => toggleBlockquote(editor),
      },
    },
  }),
  HorizontalRulePlugin.withComponent(HrElement),
];
