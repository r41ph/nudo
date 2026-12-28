import { afterAll, beforeAll, expect, it } from 'vitest';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { graphql, HttpResponse } from 'msw';
import { tokenAtom, userAtom } from '@web/features/auth/state/auth.store';
import { DocumentPage } from '@web/features/document/components/document-page';
import { i18n } from '@web/shared/lib/i18n';
import {
  MOCK_DOCUMENT,
  MOCK_PROJECT,
  MOCK_USER,
} from '@web/test/mocks/fixtures';
import { server } from '@web/test/mocks/server';
import { createStore, renderWithProviders } from '@web/test/test-utils';

// jsdom doesn't implement it, and Slate ignores events without it.
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'isContentEditable', {
    configurable: true,
    get(this: HTMLElement) {
      return (
        this.closest('[contenteditable]')?.getAttribute('contenteditable') ===
        'true'
      );
    },
  });
});

afterAll(() => {
  Reflect.deleteProperty(HTMLElement.prototype, 'isContentEditable');
});

// Uses the real editor, unlike document-page.test.tsx: a stub couldn't lose
// the text.
it('keeps the editor and its unsaved text when the language changes', async () => {
  server.use(
    graphql.query('GetDiscussions', () =>
      HttpResponse.json({ data: { allDiscussions: { nodes: [] } } })
    )
  );
  const store = createStore();
  store.set(tokenAtom, 'fake-token');
  store.set(userAtom, MOCK_USER);
  const { container } = renderWithProviders(<DocumentPage />, {
    store,
    initialRoute: `/project/${MOCK_PROJECT.id}/document/${MOCK_DOCUMENT.id}`,
    routePath: '/project/:projectId/document/:documentId',
  });
  const editor = await waitFor(() => {
    const element = container.querySelector<HTMLElement>('[data-slate-editor]');
    expect(element).not.toBeNull();
    return element!;
  });

  const text = screen.getByText('Hello world').firstChild!;
  // jsdom only focuses an editable element that has a tabindex.
  editor.tabIndex = 0;
  editor.focus();
  document.getSelection()!.collapse(text, 'Hello'.length);
  fireEvent(document, new Event('selectionchange'));
  await waitFor(() => {
    fireEvent.keyPress(editor, { key: '!', charCode: 33, which: 33 });
    expect(editor).toHaveTextContent(/^Hello!+ world$/);
  });
  const typed = editor.textContent;

  await act(() => i18n.changeLanguage('es-ES'));

  expect(screen.getByRole('textbox', { name: i18n.t('editor.label') })).toBe(
    editor
  );
  expect(editor).toHaveTextContent(typed!);
});
