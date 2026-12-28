import type { OutlineNode } from '@web/shared/types/outline.types';
import type { TreeMap } from '@web/features/outline/components/outline-tree.types';

export function buildTreeMap(nodes: OutlineNode[]): TreeMap {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const childrenOf = new Map<string | null, OutlineNode[]>();
  for (const node of nodes) {
    const group = childrenOf.get(node.parentId) ?? [];
    group.push(node);
    childrenOf.set(node.parentId, group);
  }
  for (const group of childrenOf.values()) {
    group.sort((a, b) => a.position - b.position);
  }

  // `visiting` keeps this terminating if a direct parent_id patch ever
  // introduced a cycle.
  const rolled = new Map<string, number>();
  const visiting = new Set<string>();
  const rolledWordCount = (id: string): number => {
    const cached = rolled.get(id);
    if (cached !== undefined) return cached;
    if (visiting.has(id)) return byId.get(id)?.wordCount ?? 0;
    visiting.add(id);
    const own = byId.get(id)?.wordCount ?? 0;
    const total = (childrenOf.get(id) ?? []).reduce(
      (sum, child) => sum + rolledWordCount(child.id),
      own
    );
    visiting.delete(id);
    rolled.set(id, total);
    return total;
  };

  const map: TreeMap = {
    root: {
      item: { type: 'root' },
      children: (childrenOf.get(null) ?? []).map((n) => n.id),
    },
  };

  for (const node of nodes) {
    const children = childrenOf.get(node.id) ?? [];
    map[node.id] = {
      item: {
        type: 'node',
        id: node.id,
        title: node.title,
        kind: node.kind,
        status: node.status,
        wordCount: rolledWordCount(node.id),
        hasChildren: children.length > 0,
      },
      children: children.map((c) => c.id),
    };
  }

  return map;
}

// `seen` keeps this terminating if the map ever contained a cycle.
export function countDescendants(map: TreeMap, id: string): number {
  const seen = new Set([id]);
  const stack = [...(map[id]?.children ?? [])];
  let count = 0;
  while (stack.length) {
    const current = stack.pop() as string;
    if (seen.has(current)) continue;
    seen.add(current);
    count++;
    stack.push(...(map[current]?.children ?? []));
  }
  return count;
}

export function parentIdOf(map: TreeMap, id: string): string | undefined {
  return Object.keys(map).find((key) => map[key].children.includes(id));
}

/** `insertionIndex` counts only the rows shown, without the dragged one. */
export function childrenAfterDrop(
  children: string[],
  hidden: ReadonlySet<string>,
  draggedId: string,
  insertionIndex: number | undefined
): string[] {
  const rest = children.filter((id) => id !== draggedId);
  if (insertionIndex === undefined) return [...rest, draggedId];
  const shown = rest.filter((id) => !hidden.has(id));
  const previous = shown[insertionIndex - 1];
  const at = previous === undefined ? 0 : rest.indexOf(previous) + 1;
  return [...rest.slice(0, at), draggedId, ...rest.slice(at)];
}

/** Moves a row past the next one shown in that direction, or returns null. */
export function childrenAfterStep(
  children: string[],
  hidden: ReadonlySet<string>,
  id: string,
  direction: -1 | 1
): string[] | null {
  const shown = children.filter((child) => !hidden.has(child));
  const neighbour = shown[shown.indexOf(id) + direction];
  if (neighbour === undefined) return null;
  const rest = children.filter((child) => child !== id);
  const at = rest.indexOf(neighbour) + (direction === 1 ? 1 : 0);
  return [...rest.slice(0, at), id, ...rest.slice(at)];
}

export type TreeStore = {
  getSnapshot: () => TreeMap;
  subscribe: (listener: () => void) => () => void;
  set: (next: TreeMap) => void;
  mutateChildren: (itemId: string, newChildren: string[]) => void;
};

export function createTreeStore(initial: TreeMap): TreeStore {
  let data = initial;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((l) => l());
  return {
    getSnapshot: () => data,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    set: (next) => {
      if (Object.is(data, next)) return;
      data = next;
      notify();
    },
    mutateChildren: (itemId, newChildren) => {
      const existing = data[itemId];
      if (!existing) return;
      data = {
        ...data,
        [itemId]: { ...existing, children: newChildren },
      };
      notify();
    },
  };
}
