import { describe, expect, it } from 'vitest';
import { KEYS } from 'platejs';
import { blockLabel, markChangeLabel } from '@ui/lib/suggestion-labels';
import { i18n } from '@web/shared/lib/i18n';

const block = (type: string, props = {}) => ({
  type,
  children: [{ text: '' }],
  ...props,
});

describe('blockLabel', () => {
  it.each([
    [block(KEYS.h1), 'Heading 1'],
    [block(KEYS.blockquote), 'Blockquote'],
    [block(KEYS.p), 'Paragraph'],
    [block(KEYS.p, { [KEYS.listType]: KEYS.ol }), 'Ordered List'],
    [block(KEYS.p, { [KEYS.listType]: KEYS.ul }), 'List'],
    [block(KEYS.p, { [KEYS.listType]: KEYS.listTodo }), 'Todo List'],
  ])('names %o "%s"', (node, label) => {
    expect(blockLabel(i18n.t, node)).toBe(label);
  });

  it('falls back to the type of a block without a name', () => {
    expect(blockLabel(i18n.t, block('mystery'))).toBe('mystery');
  });
});

describe('markChangeLabel', () => {
  it('has separate wording for adding and removing a mark', () => {
    expect(markChangeLabel(i18n.t, 'added', KEYS.bold)).toBe('Bold');
    expect(markChangeLabel(i18n.t, 'removed', KEYS.bold)).toBe('Remove bold');
    expect(markChangeLabel(i18n.t, 'removed', KEYS.fontSize)).toBe(
      'Remove font size'
    );
  });

  it('falls back to the key of a mark without a name', () => {
    expect(markChangeLabel(i18n.t, 'added', 'mystery')).toBe('mystery');
    expect(markChangeLabel(i18n.t, 'removed', 'mystery')).toBe(
      'Remove mystery'
    );
  });
});
