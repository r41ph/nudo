import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor, fireEvent } from '@testing-library/react';
import { graphql, HttpResponse } from 'msw';
import { DocumentPage } from '@web/features/document/components/document-page';
import { renderWithProviders, createStore } from '@web/test/test-utils';
import { tokenAtom, userAtom } from '@web/features/auth/state/auth.store';
import { currentDocumentAtom } from '@web/features/document/state/document.store';
import {
  MOCK_USER,
  MOCK_DOCUMENT,
  MOCK_PROJECT,
} from '@web/test/mocks/fixtures';
import { server } from '@web/test/mocks/server';

vi.mock('@web/layouts/document-layout', () => ({
  DocumentLayout: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="document-layout">{children}</div>
  ),
}));

vi.mock('@nudo/ui/src/components/main-editor/main-editor', () => ({
  MainEditor: ({
    children,
    enabledTools,
  }: {
    children?: React.ReactNode;
    enabledTools: string[];
  }) => (
    <div data-testid="main-editor" data-tools={JSON.stringify(enabledTools)}>
      {children}
    </div>
  ),
}));

vi.mock('@web/features/toolbar/components/toolbar-dialog', () => ({
  EditorToolbarDialog: () => (
    <div data-testid="toolbar-dialog">ToolbarDialog</div>
  ),
}));

const mockNavigate = vi.fn();
let mockParams: Record<string, string> = {};

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useParams: () => mockParams,
    useNavigate: () => mockNavigate,
  };
});

describe('DocumentPage', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    mockParams = { projectId: MOCK_PROJECT.id, documentId: MOCK_DOCUMENT.id };
  });

  it('redirects to /login when not authenticated', async () => {
    const store = createStore();
    renderWithProviders(<DocumentPage />, { store });

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/login');
    });
  });

  it('shows loading state while fetching document', () => {
    const store = createStore();
    store.set(tokenAtom, 'fake-token');
    store.set(userAtom, MOCK_USER);

    renderWithProviders(<DocumentPage />, { store });
    expect(screen.getByRole('main')).toHaveTextContent('Loading document...');
  });

  it('renders the editor when document is loaded', async () => {
    const store = createStore();
    store.set(tokenAtom, 'fake-token');
    store.set(userAtom, MOCK_USER);

    renderWithProviders(<DocumentPage />, { store });

    await waitFor(() => {
      expect(screen.getByTestId('main-editor')).toBeInTheDocument();
    });
    expect(screen.getByTestId('toolbar-dialog')).toBeInTheDocument();
  });

  it('sets currentDocumentAtom when document loads', async () => {
    const store = createStore();
    store.set(tokenAtom, 'fake-token');
    store.set(userAtom, MOCK_USER);

    renderWithProviders(<DocumentPage />, { store });

    await waitFor(() => {
      const doc = store.get(currentDocumentAtom);
      expect(doc).toMatchObject({
        id: MOCK_DOCUMENT.id,
        title: MOCK_DOCUMENT.title,
      });
    });
  });

  it('shows error when document is not found', async () => {
    mockParams = {
      projectId: MOCK_PROJECT.id,
      documentId: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    };

    server.use(
      graphql.query('GetDocument', () => {
        return HttpResponse.json({
          data: { documentById: null },
        });
      })
    );

    const store = createStore();
    store.set(tokenAtom, 'fake-token');
    store.set(userAtom, MOCK_USER);

    renderWithProviders(<DocumentPage />, { store });

    await waitFor(() => {
      expect(screen.getByRole('main')).toHaveTextContent('Document not found');
    });
  });

  it('hides the raw error when the document fails to load', async () => {
    server.use(
      graphql.query('GetDocument', () =>
        HttpResponse.json({ errors: [{ message: 'boom' }] }, { status: 500 })
      )
    );
    const store = createStore();
    store.set(tokenAtom, 'fake-token');
    store.set(userAtom, MOCK_USER);

    renderWithProviders(<DocumentPage />, { store });

    expect(
      await screen.findByText('Failed to load document')
    ).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveTextContent(
      'Failed to load document'
    );
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
  });

  it('does not fetch when id is an invalid UUID', () => {
    mockParams = { projectId: MOCK_PROJECT.id, documentId: 'not-a-uuid' };

    const store = createStore();
    store.set(tokenAtom, 'fake-token');
    store.set(userAtom, MOCK_USER);

    renderWithProviders(<DocumentPage />, { store });

    expect(screen.getByText('Document not found')).toBeInTheDocument();
  });

  it('offers a create button on the not-found placeholder', async () => {
    mockParams = {
      projectId: MOCK_PROJECT.id,
      documentId: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    };
    server.use(
      graphql.query('GetDocument', () =>
        HttpResponse.json({ data: { documentById: null } })
      )
    );

    const store = createStore();
    store.set(tokenAtom, 'fake-token');
    store.set(userAtom, MOCK_USER);

    renderWithProviders(<DocumentPage />, { store });

    expect(
      await screen.findByRole('button', { name: /new document/i })
    ).toBeInTheDocument();
  });

  it('creates a document from the placeholder and navigates to it', async () => {
    mockParams = {
      projectId: MOCK_PROJECT.id,
      documentId: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    };
    let createKind: unknown;
    server.use(
      graphql.query('GetDocument', () =>
        HttpResponse.json({ data: { documentById: null } })
      ),
      graphql.mutation('CreateNode', ({ variables }) => {
        createKind = variables.kind;
        return HttpResponse.json({
          data: { createNode: { document: MOCK_DOCUMENT } },
        });
      })
    );

    const store = createStore();
    store.set(tokenAtom, 'fake-token');
    store.set(userAtom, MOCK_USER);

    renderWithProviders(<DocumentPage />, { store });

    fireEvent.click(
      await screen.findByRole('button', { name: /new document/i })
    );

    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith(
        `/project/${MOCK_PROJECT.id}/document/${MOCK_DOCUMENT.id}`
      )
    );
    // Any other kind would be rejected by the DB's `kind` CHECK constraint.
    expect(createKind).toBe('document');
  });

  it('surfaces a failure when creating from the placeholder fails', async () => {
    mockParams = {
      projectId: MOCK_PROJECT.id,
      documentId: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    };
    server.use(
      graphql.query('GetDocument', () =>
        HttpResponse.json({ data: { documentById: null } })
      ),
      graphql.mutation('CreateNode', () =>
        HttpResponse.json(
          { errors: [{ message: 'Create failed' }] },
          { status: 500 }
        )
      )
    );

    const store = createStore();
    store.set(tokenAtom, 'fake-token');
    store.set(userAtom, MOCK_USER);

    renderWithProviders(<DocumentPage />, { store });

    fireEvent.click(
      await screen.findByRole('button', { name: /new document/i })
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /couldn't create the document/i
    );
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
