// Baseline: remove an entry with its fix, never add one.
// See .claude/rules/accessibility.md.
type KnownRule = 'color-contrast';

export const knownViolations = (...ids: KnownRule[]) => ({
  a11y: { config: { rules: ids.map((id) => ({ id, enabled: false })) } },
});
