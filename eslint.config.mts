import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import i18next from 'eslint-plugin-i18next';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import pluginReact from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig } from 'eslint/config';

export default defineConfig([
  // Ignore common build artifacts and dependencies
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/.next/**',
      '**/coverage/**',
      '**/.cache/**',
      '**/.astro/**',
      '**/storybook-static/**',
      // Design-handoff prototypes: visual reference only, not linted.
      'docs/**',
      // shadcn-managed UI primitives (packages/ui/src/components/ui), not linted.
      'packages/ui/src/components/ui/**',
    ],
  },
  {
    files: ['**/*.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    plugins: { js },
    extends: ['js/recommended'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
  // Use recommended rules WITHOUT type-checking for better performance
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    languageOptions: {
      parserOptions: {
        // Remove projectService and type-checking for speed
        // If you need type-checking, run it separately: tsc --noEmit
      },
    },
  },
  {
    files: ['**/*.cjs'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    ...pluginReact.configs.flat.recommended,
    settings: {
      react: {
        version: 'detect',
      },
    },
    rules: {
      ...pluginReact.configs.flat.recommended.rules,
      'react/react-in-jsx-scope': 'off',
      'react/jsx-uses-react': 'off',
    },
  },
  reactHooks.configs.flat.recommended,
  {
    files: ['apps/web/**/*.{js,jsx,ts,tsx}', 'packages/ui/src/**/*.{ts,tsx}'],
    extends: [jsxA11y.flatConfigs.recommended],
  },
  {
    files: ['apps/web/src/**/*.tsx'],
    ignores: ['**/*.test.tsx', 'apps/web/src/test/**'],
    plugins: { i18next },
    rules: {
      'i18next/no-literal-string': [
        'error',
        {
          mode: 'jsx-only',
          'should-validate-template': true,
          'jsx-attributes': {
            include: ['aria-label', 'title', 'placeholder', 'alt'],
          },
          // Replaces the plugin's defaults, which allow any all-caps text.
          words: { exclude: ['nudo', /^\P{L}+$/u] },
          message: 'Move this text to apps/web/src/locales/en-GB.json',
        },
      ],
    },
  },
  {
    files: ['apps/**/*.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    rules: {
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'react/no-danger': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'AssignmentExpression > MemberExpression.left[property.name=/^(innerHTML|outerHTML)$/]',
          message:
            'Assigning HTML strings is an XSS sink; render through React instead. See .claude/rules/security.md.',
        },
      ],
    },
  },
]);
