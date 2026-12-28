import { describe, it, expect } from 'vitest';
import {
  buildTreeMap,
  childrenAfterDrop,
  childrenAfterStep,
  countDescendants,
  moveDestinations,
} from '@web/features/outline/components/outline-tree.utils';
import type { TreeMap } from '@web/features/outline/components/outline-tree.types';
import type { OutlineNode } from '@web/shared/types/outline.types';

const node = (id: string, over: Partial<OutlineNode> = {}): OutlineNode => ({
  id,
  title: id,
  parentId: null,
  position: 0,
  kind: 'document',
  status: null,
  wordCount: 0,
  pov: '',
  ...over,
});

function nodeItem(map: TreeMap, id: string) {
  const item = map[id]?.item;
  if (!item || item.type !== 'node') throw new Error(`${id} is not a node`);
  return item;
}

describe('buildTreeMap', () => {
  it('returns just the root for an empty outline', () => {
    const map = buildTreeMap([]);
    expect(map.root).toEqual({ item: { type: 'root' }, children: [] });
  });

  it('places root nodes (parentId null) in root.children ordered by position', () => {
    const map = buildTreeMap([
      node('a', { position: 1 }),
      node('b', { position: 0 }),
    ]);
    expect(map.root.children).toEqual(['b', 'a']);
  });

  it('groups children under their parent, ordered by position', () => {
    const map = buildTreeMap([
      node('f', { kind: 'folder' }),
      node('c2', { parentId: 'f', position: 1 }),
      node('c1', { parentId: 'f', position: 0 }),
    ]);
    expect(map['f'].children).toEqual(['c1', 'c2']);
  });

  it('carries the node fields onto the item, with hasChildren=false for a leaf', () => {
    const map = buildTreeMap([
      node('d', {
        title: 'Doc',
        kind: 'document',
        status: 'drafting',
        wordCount: 5,
      }),
    ]);
    expect(nodeItem(map, 'd')).toEqual({
      type: 'node',
      id: 'd',
      title: 'Doc',
      kind: 'document',
      status: 'drafting',
      wordCount: 5,
      hasChildren: false,
    });
    expect(map['d'].children).toEqual([]);
  });

  it('marks a parent as hasChildren', () => {
    const map = buildTreeMap([
      node('f', { kind: 'folder' }),
      node('c', { parentId: 'f' }),
    ]);
    expect(nodeItem(map, 'f').hasChildren).toBe(true);
  });

  it('rolls word counts up the subtree (own + every descendant)', () => {
    const map = buildTreeMap([
      node('f', { kind: 'folder', wordCount: 0 }),
      node('c1', { parentId: 'f', wordCount: 10 }),
      node('c2', { parentId: 'f', wordCount: 5 }),
    ]);
    expect(nodeItem(map, 'f').wordCount).toBe(15);
  });

  it('rolls word counts through multiple levels', () => {
    const map = buildTreeMap([
      node('f', { kind: 'folder', wordCount: 0 }),
      node('sub', { parentId: 'f', kind: 'folder', wordCount: 1 }),
      node('leaf', { parentId: 'sub', wordCount: 4 }),
    ]);
    expect(nodeItem(map, 'leaf').wordCount).toBe(4); // own only
    expect(nodeItem(map, 'sub').wordCount).toBe(5); // 1 + 4
    expect(nodeItem(map, 'f').wordCount).toBe(5); // 0 + 5
  });
});

describe('countDescendants', () => {
  it('returns 0 for a leaf', () => {
    const map = buildTreeMap([node('a')]);
    expect(countDescendants(map, 'a')).toBe(0);
  });

  it('counts every node in the subtree, not just direct children', () => {
    const map = buildTreeMap([
      node('f', { kind: 'folder' }),
      node('c1', { parentId: 'f', kind: 'folder', position: 0 }),
      node('c2', { parentId: 'f', position: 1 }),
      node('g1', { parentId: 'c1', position: 0 }),
      node('g2', { parentId: 'c1', position: 1 }),
    ]);
    expect(countDescendants(map, 'f')).toBe(4);
    expect(countDescendants(map, 'c1')).toBe(2);
    expect(countDescendants(map, 'c2')).toBe(0);
  });

  it('returns 0 for an unknown id', () => {
    expect(countDescendants(buildTreeMap([]), 'nope')).toBe(0);
  });

  it('terminates on a cyclic map instead of looping forever', () => {
    const map = buildTreeMap([
      node('a', { kind: 'folder' }),
      node('b', { parentId: 'a' }),
    ]);
    map.b.children = ['a'];
    expect(countDescendants(map, 'a')).toBe(1);
  });
});

const NONE = new Set<string>();

describe('childrenAfterDrop', () => {
  it.each([
    [0, ['c', 'a', 'b']],
    [1, ['a', 'c', 'b']],
    [2, ['a', 'b', 'c']],
  ])('puts the row at index %i of the others', (index, expected) => {
    expect(childrenAfterDrop(['a', 'b', 'c'], NONE, 'c', index)).toEqual(
      expected
    );
  });

  it('appends when dropped onto the parent', () => {
    expect(childrenAfterDrop(['a', 'b'], NONE, 'x', undefined)).toEqual([
      'a',
      'b',
      'x',
    ]);
  });

  it('counts only shown rows but keeps the hidden ones', () => {
    const hidden = new Set(['h1', 'h2']);
    expect(
      childrenAfterDrop(['sep', 'h1', 'h2', 'end', 'x'], hidden, 'x', 2)
    ).toEqual(['sep', 'h1', 'h2', 'end', 'x']);
  });
});

describe('childrenAfterStep', () => {
  it('swaps with the neighbour', () => {
    expect(childrenAfterStep(['a', 'b', 'c'], NONE, 'b', -1)).toEqual([
      'b',
      'a',
      'c',
    ]);
    expect(childrenAfterStep(['a', 'b', 'c'], NONE, 'b', 1)).toEqual([
      'a',
      'c',
      'b',
    ]);
  });

  it('returns null at either end', () => {
    expect(childrenAfterStep(['a', 'b'], NONE, 'a', -1)).toBeNull();
    expect(childrenAfterStep(['a', 'b'], NONE, 'b', 1)).toBeNull();
  });

  it('passes one shown row without jumping over the hidden run before it', () => {
    const hidden = new Set(['h']);
    expect(
      childrenAfterStep(['sep', 'h', 'sep2', 'a'], hidden, 'a', -1)
    ).toEqual(['sep', 'h', 'a', 'sep2']);
  });
});

describe('moveDestinations', () => {
  const map = buildTreeMap([
    node('f1', { kind: 'folder', position: 0 }),
    node('f1a', { kind: 'folder', parentId: 'f1', position: 0 }),
    node('deep', { parentId: 'f1a' }),
    node('sep', { kind: 'separator', position: 1 }),
    node('f2', { kind: 'folder', position: 2 }),
    node('doc', { position: 3 }),
  ]);
  const ids = (id: string) => moveDestinations(map, id).map((d) => d.id);

  it('lists folders in outline order with their depth and parent', () => {
    expect(moveDestinations(map, 'doc')).toEqual([
      { id: 'f1', title: 'f1', depth: 1, parentTitle: null },
      { id: 'f1a', title: 'f1a', depth: 2, parentTitle: 'f1' },
      { id: 'f2', title: 'f2', depth: 1, parentTitle: null },
    ]);
  });

  it('offers the top level to a nested row, without its current parent', () => {
    expect(ids('deep')).toEqual(['root', 'f1', 'f2']);
  });

  it('leaves out a folder and everything inside it', () => {
    expect(ids('f1')).toEqual(['f2']);
  });
});
