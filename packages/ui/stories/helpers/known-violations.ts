// Baseline: remove an entry with its fix, never add one.
// See .claude/rules/accessibility.md.
type KnownRule =
  | 'aria-hidden-focus'
  | 'aria-input-field-name'
  | 'aria-prohibited-attr'
  | 'aria-required-parent'
  | 'aria-valid-attr-value'
  | 'color-contrast'
  | 'label-content-name-mismatch'
  | 'target-size';

export const knownViolations = (...ids: KnownRule[]) => ({
  a11y: { config: { rules: ids.map((id) => ({ id, enabled: false })) } },
});
