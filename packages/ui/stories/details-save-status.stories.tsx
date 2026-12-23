import type { Meta, StoryObj } from '@storybook/react-vite';
import { DetailsSaveStatus } from '@web/features/document/components/details-save-status';
import { knownViolations } from './helpers/known-violations';

const meta = {
  title: 'Document/DetailsSaveStatus',
  component: DetailsSaveStatus,
  parameters: { layout: 'centered' },
  args: { state: 'idle', onRetry: () => {} },
} satisfies Meta<typeof DetailsSaveStatus>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Idle: Story = {};

export const Saving: Story = { args: { state: 'saving' } };

export const Saved: Story = {
  args: { state: 'saved' },
  parameters: knownViolations('color-contrast'),
};

export const Failed: Story = { args: { state: 'error' } };
