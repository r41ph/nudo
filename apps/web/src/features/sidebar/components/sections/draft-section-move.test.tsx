import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { graphql, HttpResponse } from 'msw';
import { toast } from 'sonner';
import { DraftSection } from '@web/features/sidebar/components/sections/draft-section';
import { queryClient } from '@web/shared/lib/query-client';
import type { OutlineNode } from '@web/shared/types/outline.types';
import { MOCK_PROJECT } from '@web/test/mocks/fixtures';
import { server } from '@web/test/mocks/server';
import { renderWithProviders } from '@web/test/test-utils';

vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));

const node = (id: string, position: number): OutlineNode => ({
  id,
  title: id,
  parentId: null,
  position,
  kind: 'document',
  status: null,
  wordCount: 0,
  pov: '',
});

const rowNames = () =>
  screen
    .getAllByRole('treeitem')
    .map((el) => el.getAttribute('aria-label')?.replace(' 0 words', ''));

beforeEach(() => {
  vi.mocked(toast.error).mockClear();
  // jsdom doesn't implement it; the tree scrolls to the focused row.
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => queryClient.clear());

describe('DraftSection — a move that fails to save', () => {
  it.each([
    ['the refetch returns the same outline', false],
    ['the refetch fails too', true],
  ])('puts the row back when %s', async (_, refetchFails) => {
    let outlineRequests = 0;
    let failMove = () => {};
    const moveFailed = new Promise<void>((resolve) => {
      failMove = resolve;
    });
    server.use(
      graphql.query('GetOutline', () => {
        outlineRequests++;
        return outlineRequests > 1 && refetchFails
          ? HttpResponse.json({ errors: [{ message: 'boom' }] })
          : HttpResponse.json({
              data: {
                allDocuments: { nodes: [node('One', 0), node('Two', 1)] },
              },
            });
      }),
      graphql.mutation('MoveAndReorderNode', async () => {
        await moveFailed;
        return HttpResponse.json({ errors: [{ message: 'boom' }] });
      })
    );
    const user = userEvent.setup();
    renderWithProviders(<DraftSection />, {
      queryClient,
      initialRoute: `/project/${MOCK_PROJECT.id}`,
      routePath: '/project/:projectId',
    });

    await user.click(
      await screen.findByRole('button', { name: 'Actions for Two' })
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Move up' }));
    await waitFor(() => expect(rowNames()).toEqual(['Two', 'One']));

    failMove();

    await waitFor(() => expect(outlineRequests).toBeGreaterThan(1));
    expect(toast.error).toHaveBeenCalledWith('Could not move — try again.', {
      id: 'outline-move-error',
    });
    await waitFor(() => expect(rowNames()).toEqual(['One', 'Two']));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});
