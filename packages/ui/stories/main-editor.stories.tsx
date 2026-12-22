import { useEffect } from 'react';
import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { normalizeNodeId } from 'platejs';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { MainEditor } from '@ui/components/main-editor/main-editor';
import { EditorToolbarDialog } from '@web/features/toolbar/components/toolbar-dialog';
import { TOOLBAR_TOOLS } from '@web/features/toolbar/toolbar.constants';
import { dialogAtom } from '@web/shared/state/dialog.atom';
import { enabledToolsAtom } from '@web/features/toolbar/state/toolbar.store';
import type { ToolbarToolName } from '@web/features/toolbar/toolbar.types';
import { DIALOG } from '@web/shared/state/dialog.constants';
import { knownViolations } from './helpers/known-violations';

const ALL_TOOLS = Object.keys(TOOLBAR_TOOLS);

const storyContent = normalizeNodeId([
  {
    children: [{ text: 'MainEditor Story' }],
    type: 'h1',
  },
  {
    children: [
      {
        text: 'This is an interactive demo of the MainEditor component. Select any text to reveal the floating toolbar, then try out the formatting options.',
      },
    ],
    type: 'p',
  },
  {
    children: [
      {
        text: 'Use the controls panel below to toggle which tools appear in the toolbar. You can also click the settings icon on the right side of the toolbar to open the tool customisation dialog.',
      },
    ],
    type: 'p',
  },
]);

const quoteContent = normalizeNodeId([
  {
    children: [
      { children: [{ text: 'A quote, first paragraph.' }], type: 'p' },
      { children: [{ text: 'A quote, second paragraph.' }], type: 'p' },
      { children: [{ text: 'A quote, third paragraph.' }], type: 'p' },
    ],
    type: 'blockquote',
  },
]);

function MainEditorWithDialog({
  enabledTools: initialEnabledTools,
  content = storyContent,
}: {
  enabledTools: ToolbarToolName[];
  content?: unknown[];
}) {
  const [dialogState, setDialog] = useAtom(dialogAtom);
  const enabledTools = useAtomValue(enabledToolsAtom);
  const setEnabledTools = useSetAtom(enabledToolsAtom);
  const isDialogOpen = dialogState.activeDialog === DIALOG.EDITOR_TOOLBAR;

  useEffect(() => {
    setEnabledTools(initialEnabledTools);
  }, [initialEnabledTools, setEnabledTools]);

  return (
    <MainEditor
      enabledTools={enabledTools}
      isDialogOpen={isDialogOpen}
      handleEditToolbarDialog={() =>
        setDialog({ activeDialog: DIALOG.EDITOR_TOOLBAR })
      }
      initialContent={content}
      onContentChange={() => {}}
    >
      <EditorToolbarDialog />
    </MainEditor>
  );
}

const meta: Meta<typeof MainEditor> = {
  title: 'MainEditor',
  component: MainEditor,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
  args: {
    enabledTools: ['bold', 'italic'],
  },
  argTypes: {
    enabledTools: {
      control: 'check',
      options: ALL_TOOLS,
    },
  },
  render: (args) => <MainEditorWithDialog enabledTools={args.enabledTools} />,
};

export default meta;
type Story = StoryObj<typeof MainEditor>;

export const Default: Story = {
  parameters: knownViolations('aria-input-field-name'),
};

export const AllTools: Story = {
  parameters: knownViolations('aria-input-field-name'),
  args: {
    enabledTools: ALL_TOOLS,
  },
};

// Press ¶ on the heading: the button should light up while the caret is in a
// paragraph, and the toolbar should stay open with the caret intact.
export const BlockTypeTools: Story = {
  parameters: knownViolations('aria-input-field-name'),
  args: {
    enabledTools: ['paragraph', 'headings', 'blockquote'],
  },
};

// ¶, a heading or the Quote button on the middle paragraph should lift only
// that paragraph out, leaving a quote above and below.
export const Blockquotes: Story = {
  parameters: knownViolations('aria-input-field-name'),
  args: {
    enabledTools: ['paragraph', 'headings', 'blockquote'],
  },
  render: (args) => (
    <MainEditorWithDialog
      enabledTools={args.enabledTools}
      content={quoteContent}
    />
  ),
};
