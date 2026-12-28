import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { MOVE_AND_REORDER_NODE } from '@web/shared/api/outline.api';
import { graphqlClient } from '@web/shared/lib/graphql-client';
import { queryClient } from '@web/shared/lib/query-client';
import type { Positions } from '@web/features/outline/components/outline-tree.types';

// headless-tree already shows the new order optimistically; this only persists
// it and refetches.
export function useSidebarDnd({
  onMoveFailed,
}: { onMoveFailed?: () => void } = {}) {
  const { t } = useTranslation();
  const { mutate: moveNode } = useMutation({
    mutationFn: (variables: {
      nodeId: string;
      targetParentId: string | null;
      nodePositions: Positions[];
    }) => graphqlClient.request(MOVE_AND_REORDER_NODE, variables),
    // The refetch can't undo a rejected move: an unchanged outline keeps its
    // reference, so nothing re-renders.
    onError: () => {
      onMoveFailed?.();
      toast.error(t('outline.moveError'), { id: 'outline-move-error' });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['outline'] }),
  });

  return { moveNode };
}
