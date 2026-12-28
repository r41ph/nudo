import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useAtomValue, useSetAtom } from 'jotai';
import { PlusIcon } from 'lucide-react';
import {
  GET_DOCUMENT,
  CREATE_NODE,
} from '@web/features/document/api/document.api';
import { graphqlClient } from '@web/shared/lib/graphql-client';
import { queryClient } from '@web/shared/lib/query-client';
import { Button } from '@ui/components/ui/button';
import {
  currentDocumentAtom,
  liveWordCountAtom,
} from '@web/features/document/state/document.store';
import { enabledToolsAtom } from '@web/features/toolbar/state/toolbar.store';
import {
  dialogAtom,
  isToolbarDialogOpenAtom,
} from '@web/shared/state/dialog.atom';
import {
  isAuthenticatedAtom,
  userIdAtom,
} from '@web/features/auth/state/auth.store';
import { DocumentLayout } from '@web/layouts/document-layout';
import { MainEditor } from '@nudo/ui/src/components/main-editor/main-editor';
import { EditorToolbarDialog } from '@web/features/toolbar/components/toolbar-dialog';
import { useAutoSave } from '@web/features/document/components/document-page.hooks';
import { useDocumentDiscussions } from '@web/features/document/hooks/use-document-discussions';
import {
  useToolbarSettingsSync,
  useUserPreferences,
} from '@web/features/toolbar/hooks/toolbar.hooks';
import { isValidUuid } from '@web/shared/lib/uuid';
import { useProjectId } from '@web/shared/hooks/use-project-id';
import { documentPath } from '@web/shared/lib/routes';
import type { Value } from 'platejs';
import type { NodeKind, NodeStatus } from '@web/shared/types/outline.types';
import { DIALOG } from '@web/shared/state/dialog.constants';

type GetDocumentResponse = {
  documentById: {
    id: string;
    title: string;
    content: Value;
    plainText: string;
    wordCount: number;
    kind: NodeKind;
    status: NodeStatus | null;
    summary: string;
    pov: string;
    notes: string;
    createdAt: string;
    updatedAt: string;
  } | null;
};

export function DocumentPage() {
  const { t } = useTranslation();
  const { documentId: id } = useParams<{ documentId: string }>();
  const projectId = useProjectId();
  const navigate = useNavigate();
  const isAuthenticated = useAtomValue(isAuthenticatedAtom);
  const userId = useAtomValue(userIdAtom);
  const isDialogOpen = useAtomValue(isToolbarDialogOpenAtom);
  const setDialog = useSetAtom(dialogAtom);
  const enabledTools = useAtomValue(enabledToolsAtom);
  const setCurrentDocument = useSetAtom(currentDocumentAtom);
  const setLiveWordCount = useSetAtom(liveWordCountAtom);
  const isValidId = !!id && isValidUuid(id);

  const { data, isLoading, error } = useQuery({
    queryKey: ['document', id],
    queryFn: () =>
      graphqlClient.request<GetDocumentResponse>(GET_DOCUMENT, { id }),
    enabled: isValidId && isAuthenticated,
  });

  const doc = data?.documentById;

  const { scheduleAutoSave } = useAutoSave(id || null);

  const {
    currentUserId: discussionUserId,
    discussions,
    users,
    onCreateDiscussion,
    onAddReply,
    onEditComment,
    onDeleteComment,
    onDeleteDiscussion,
    onResolveDiscussion,
    pruneOrphanedDiscussions,
  } = useDocumentDiscussions(id || null, false);

  const discussionData = useMemo(
    () => ({
      currentUserId: discussionUserId,
      discussions,
      users,
      onCreateDiscussion,
      onAddReply,
      onEditComment,
      onDeleteComment,
      onDeleteDiscussion,
      onResolveDiscussion,
      pruneOrphanedDiscussions,
    }),
    [
      discussionUserId,
      discussions,
      users,
      onCreateDiscussion,
      onAddReply,
      onEditComment,
      onDeleteComment,
      onDeleteDiscussion,
      onResolveDiscussion,
      pruneOrphanedDiscussions,
    ]
  );

  const liveCountTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (liveCountTimerRef.current) clearTimeout(liveCountTimerRef.current);
    };
  }, []);

  const handleContentChange = useCallback(
    (content: unknown[]) => {
      scheduleAutoSave(content);
    },
    [scheduleAutoSave]
  );

  const handleWordCountChange = useCallback(
    (count: number) => {
      if (id) {
        if (liveCountTimerRef.current) clearTimeout(liveCountTimerRef.current);
        liveCountTimerRef.current = setTimeout(() => {
          setLiveWordCount({ documentId: id, count });
        }, 500);
      }
    },
    [id, setLiveWordCount]
  );

  const handleEditToolbarDialog = useCallback(() => {
    setDialog({ activeDialog: DIALOG.EDITOR_TOOLBAR });
  }, [setDialog]);

  const {
    mutate: createDocument,
    isPending: creating,
    isError: createFailed,
  } = useMutation({
    mutationFn: (variables: { title: string; content: unknown }) =>
      graphqlClient.request<{
        createNode: { document: { id: string } };
      }>(CREATE_NODE, {
        projectId,
        kind: 'document',
        parentId: null,
        title: variables.title,
        content: variables.content,
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['outline'] });
      navigate(documentPath(projectId!, created.createNode.document.id));
    },
  });

  const handleCreateDocument = useCallback(() => {
    createDocument({
      title: t('document.newTitle'),
      content: [{ type: 'p', children: [{ text: '' }] }],
    });
  }, [createDocument, t]);

  const { isHydrated } = useUserPreferences();
  useToolbarSettingsSync(userId, enabledTools, isHydrated);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (doc) {
      setCurrentDocument({
        id: doc.id,
        title: doc.title,
        content: doc.content,
        wordCount: doc.wordCount,
      });
    }
  }, [doc, setCurrentDocument]);

  if (isLoading) {
    return (
      <main className="flex h-64 flex-1 items-center justify-center text-gray-500">
        {t('document.loading')}
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex h-64 flex-1 items-center justify-center text-red-500">
        {t('document.loadError')}
      </main>
    );
  }

  if (!doc) {
    return (
      <main className="flex h-64 flex-1 flex-col items-center justify-center gap-4">
        <p className="text-gray-500">{t('document.notFound')}</p>
        <Button onClick={handleCreateDocument} disabled={creating}>
          <PlusIcon className="h-4 w-4 mr-2" />
          {t('document.new')}
        </Button>
        {createFailed && (
          <p role="alert" className="text-sm text-red-500">
            {t('document.createError')}
          </p>
        )}
      </main>
    );
  }

  return (
    <DocumentLayout details={doc}>
      <MainEditor
        key={doc.id}
        handleEditToolbarDialog={handleEditToolbarDialog}
        enabledTools={enabledTools}
        isDialogOpen={isDialogOpen}
        initialContent={doc.content}
        discussionData={discussionData}
        onContentChange={handleContentChange}
        onWordCountChange={handleWordCountChange}
      >
        <EditorToolbarDialog />
      </MainEditor>
    </DocumentLayout>
  );
}
