import React from 'react';
import { i18n } from '@web/shared/lib/i18n';
import { DEFAULT_LOCALE } from '@web/shared/lib/locale';
import './storybook.css';
import { TooltipProvider } from '../src/components/ui/tooltip';
import { jotaiDecorator } from './decorators/jotai-decorator';

/** @type { import('@storybook/react-vite').Preview } */
const preview = {
  globalTypes: {
    locale: {
      description: 'Interface language',
      toolbar: {
        icon: 'globe',
        dynamicTitle: true,
        items: [
          { value: 'en-GB', title: 'English' },
          { value: 'es-ES', title: 'Español' },
        ],
      },
    },
  },
  initialGlobals: { locale: DEFAULT_LOCALE },
  loaders: [({ globals }) => i18n.changeLanguage(globals.locale)],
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
