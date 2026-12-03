import { describe, it, expect, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { KEYS } from 'platejs';

import { PlateEditor } from '@ui/components/editor/plate-editor';

// Lives here because packages/ui has no test runner. Documents saved before
// Plate 53 store blockquotes flat, with text directly inside the quote.
const legacyQuote = [
  { type: KEYS.blockquote, children: [{ text: 'An old quote' }] },
];

const renderEditor = (onContentChange = vi.fn()) =>
  render(
    <PlateEditor
      enabledTools={[]}
      handleEditToolbarDialog={() => {}}
      initialContent={legacyQuote}
      onContentChange={onContentChange}
    />
  );

describe('editor — legacy content', () => {
  it('opens a flat blockquote as a quote containing a paragraph', () => {
    const { container } = renderEditor();

    const quote = container.querySelector('blockquote');
    expect(quote?.textContent).toBe('An old quote');
    expect(quote?.querySelector('[data-slate-node="element"]')).not.toBeNull();
  });

  it('does not report a change just for opening a flat blockquote', async () => {
    const onContentChange = vi.fn();

    renderEditor(onContentChange);
    // Slate reports operations on a microtask, so a change made while loading
    // only shows up after the first render.
    await act(async () => {});

    expect(onContentChange).not.toHaveBeenCalled();
  });
});
