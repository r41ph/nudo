import React from 'react';
import '@web/shared/lib/i18n';
import './storybook.css';
import { TooltipProvider } from '../src/components/ui/tooltip';
import { jotaiDecorator } from './decorators/jotai-decorator';

/** @type { import('@storybook/react-vite').Preview } */
const preview = {
  decorators: [
    jotaiDecorator,
    (Story) =>
      React.createElement(TooltipProvider, null, React.createElement(Story)),
  ],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },

    a11y: {
      test: 'error',
      options: {
        runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
      },
    },
  },
};

export default preview;
