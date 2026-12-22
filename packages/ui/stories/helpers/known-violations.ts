// Grouped by the task in docs/specs/accessibility-remediation.tasks.md that
// fixes them. This list only shrinks: new stories must pass every rule.
type KnownRule =
  // Task 1: App shell and editor
  | 'aria-input-field-name'
  | 'target-size'
  // Task 2: ARIA misuse
  | 'aria-hidden-focus'
  | 'aria-prohibited-attr'
  | 'aria-valid-attr-value'
  | 'label-content-name-mismatch'
  // Task 3: Plot grid roles
  | 'aria-required-parent'
  // Task 4: Colour tokens
  | 'color-contrast';

export const knownViolations = (...ids: KnownRule[]) => ({
  a11y: { config: { rules: ids.map((id) => ({ id, enabled: false })) } },
});
