// Accepted exception, see .claude/rules/accessibility.md. Skips only the faded
// source item (its isDragging class); everything else is still checked.
export const dragGhostException = {
  a11y: {
    config: {
      rules: [
        {
          id: 'color-contrast',
          selector: ':not(.opacity-40, .opacity-40 *)',
        },
      ],
    },
  },
};
