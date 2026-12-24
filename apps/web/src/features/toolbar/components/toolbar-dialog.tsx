import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@ui/components/ui/dialog';
import { DIALOG } from '@web/shared/state/dialog.constants';
import { dialogAtom } from '@web/shared/state/dialog.atom';
import { useAtom } from 'jotai';
import { enabledToolsAtom } from '@web/features/toolbar/state/toolbar.store';
import { TOOLBAR_TOOLS } from '@web/features/toolbar/toolbar.constants';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useEditorRef, useEditorSelector } from 'platejs/react';
import { useTranslation } from 'react-i18next';
import { ToolbarPreview } from '@web/features/toolbar/components/toolbar-preview';
import { ToolbarToolsList } from '@web/features/toolbar/components/toolbar-tools-list';
import type { ToolbarToolName } from '@web/features/toolbar/toolbar.types';

export function EditorToolbarDialog() {
  const { t } = useTranslation();
  const [dialogState, setDialogState] = useAtom(dialogAtom);
  const isOpen = dialogState.activeDialog === DIALOG.EDITOR_TOOLBAR;
  const [enabledTools, setEnabledTools] = useAtom(enabledToolsAtom);
  const editor = useEditorRef();
  const savedSelection = useRef<typeof editor.selection>(null);

  // The selection is gone by the time the dialog opens and takes focus, so it
  // is tracked continuously.
  const currentSelection = useEditorSelector((editor) => editor.selection, []);
  const latestSelectionRef = useRef(currentSelection);

  useEffect(() => {
    if (currentSelection) {
      latestSelectionRef.current = currentSelection;
    }
  }, [currentSelection]);

  const tools = useMemo(() => {
    return Object.entries(TOOLBAR_TOOLS).map(([name, labelKey]) => ({
      name: name as ToolbarToolName,
      label: t(labelKey),
      enabled: enabledTools.includes(name as ToolbarToolName),
    }));
  }, [enabledTools, t]);

  const toggleTool = useCallback(
    (toolName: ToolbarToolName, enabled: boolean) => {
      setEnabledTools((prev) =>
        enabled ? [...prev, toolName] : prev.filter((name) => name !== toolName)
      );
    },
    [setEnabledTools]
  );

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        // `currentSelection` may already be null by the time this fires.
        if (latestSelectionRef.current) {
          savedSelection.current = latestSelectionRef.current;
        }
        setDialogState(() => ({
          activeDialog: open ? DIALOG.EDITOR_TOOLBAR : null,
        }));
      }}
    >
      <DialogContent
        className="ignore-click-outside/toolbar sm:max-w-150 max-h-[80vh] flex flex-col"
        overlayClassName="ignore-click-outside/toolbar"
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          if (!savedSelection.current) return;
          const selection = savedSelection.current;
          const editorEl = editor.api.toDOMNode(editor);
          editorEl?.focus();
          // Collapse selection first to reset waitForCollapsedSelection flag
          editor.tf.select(selection.anchor);
          // Restore expanded selection after React processes the collapse
          setTimeout(() => {
            editor.tf.select(selection);
          }, 0);
        }}
      >
        <DialogHeader className="shrink-0">
          <DialogTitle>{t('toolbar.dialogHeading')}</DialogTitle>
          <DialogDescription>
            {t('toolbar.dialogDescription')}
          </DialogDescription>
        </DialogHeader>
        <ToolbarPreview enabledTools={enabledTools} />
        <ToolbarToolsList tools={tools} onToggleTool={toggleTool} />
      </DialogContent>
    </Dialog>
  );
}
