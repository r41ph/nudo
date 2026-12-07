import { KEYS } from 'platejs';

// Leaf properties written by past bugs that no plugin registers; harmless to
// render but they persist in saved content and would leak into exports.
// `pilcrow`: the old Paragraph button was a `MarkToolbarButton` and wrote this
// mark instead of converting the block.
export const LEGACY_MARKS = ['pilcrow'] as const;

type Node = Record<string, unknown> & { children?: unknown };

// Returns the original reference when nothing was stripped, so a clean load
// doesn't mark the document dirty.
export function stripUnknownMarks<T>(value: T): T {
  if (!Array.isArray(value)) return value;

  let changed = false;

  const next = value.map((node) => {
    if (!node || typeof node !== 'object') return node;

    const current = node as Node;
    let nodeChanged = false;
    const cleaned: Node = {};

    for (const [key, val] of Object.entries(current)) {
      if ((LEGACY_MARKS as readonly string[]).includes(key)) {
        nodeChanged = true;
        continue;
      }
      cleaned[key] = val;
    }

    if (Array.isArray(current.children)) {
      const children = stripUnknownMarks(current.children);
      if (children !== current.children) {
        cleaned.children = children;
        nodeChanged = true;
      }
    }

    if (!nodeChanged) return node;

    changed = true;
    return cleaned;
  });

  return (changed ? next : value) as T;
}

// The editor registers no inline elements, so any element child is a block.
const isElement = (node: unknown) =>
  !!node && typeof node === 'object' && Array.isArray((node as Node).children);

// Mirrors Plate's normalizeBlockquoteChildren: runs of leaves become one
// paragraph each, blocks stay as they are.
const groupLeavesIntoParagraphs = (children: unknown[]) => {
  const grouped: unknown[] = [];
  let leaves: unknown[] = [];

  const flush = () => {
    if (leaves.length === 0) return;
    grouped.push({ type: KEYS.p, children: leaves });
    leaves = [];
  };

  for (const child of children) {
    if (isElement(child)) {
      flush();
      grouped.push(child);
    } else {
      leaves.push(child);
    }
  }
  flush();

  return grouped;
};

// Before Plate 53 a blockquote was a text block holding leaves directly; now it
// is a container of blocks. Plate's normalizer would convert these too, but
// only as editor operations after mount, which autosave reads as an edit.
// Done here instead so opening an old document stays clean. Returns the
// original reference when there is nothing to upgrade.
export function upgradeLegacyBlockquotes<T>(value: T): T {
  if (!Array.isArray(value)) return value;

  let changed = false;

  const next = value.map((node) => {
    if (!node || typeof node !== 'object') return node;

    const current = node as Node;
    if (!Array.isArray(current.children)) return node;

    if (
      current.type === KEYS.blockquote &&
      !current.children.every(isElement)
    ) {
      changed = true;
      return {
        ...current,
        children: groupLeavesIntoParagraphs(current.children),
      };
    }

    const children = upgradeLegacyBlockquotes(current.children);
    if (children === current.children) return node;

    changed = true;
    return { ...current, children };
  });

  return (changed ? next : value) as T;
}
