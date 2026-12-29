import {
  type Ref,
  type CSSProperties,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useTree } from '@headless-tree/react';
import {
  AssistiveDndState,
  syncDataLoaderFeature,
  dragAndDropFeature,
  hotkeysCoreFeature,
  isOrderedDragTarget,
  keyboardDragAndDropFeature,
  type FeatureImplementation,
  type HotkeysCoreDataRef,
  type ItemInstance,
  type DragTarget,
  type TreeInstance,
} from '@headless-tree/core';
import { useFormatters } from '@ui/hooks/use-formatters';
import { cn } from '@ui/lib/utils';
import { OutlineRow } from '@web/features/outline/components/outline-row';
import type {
  OutlineTreeData,
  TreeMap,
  OutlineTreeCallbacks,
} from '@web/features/outline/components/outline-tree.types';
import {
  buildTreeMap,
  childrenAfterDrop,
  childrenAfterStep,
  countDescendants,
  createTreeStore,
  foldersAround,
  isSeparatorId,
  moveDestinations,
  parentIdOf,
  separatorsOver,
} from '@web/features/outline/components/outline-tree.utils';
import type { OutlineNode } from '@web/shared/types/outline.types';

function ancestorIds(
  nodes: OutlineNode[],
  activeId: string | undefined
): string[] {
  if (!activeId) return [];
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const out: string[] = [];
  let parent = byId.get(activeId)?.parentId ?? null;
  while (parent) {
    out.push(parent);
    parent = byId.get(parent)?.parentId ?? null;
  }
  return out;
}

function isDescendant(
  map: TreeMap,
  ancestorId: string,
  nodeId: string
): boolean {
  const stack = [...(map[ancestorId]?.children ?? [])];
  while (stack.length) {
    const current = stack.pop() as string;
    if (current === nodeId) return true;
    stack.push(...(map[current]?.children ?? []));
  }
  return false;
}

// Separators can't contain anything; dropping into yourself or a descendant
// would create a cycle.
function canDropInto(
  map: TreeMap,
  draggedId: string,
  targetId: string
): boolean {
  if (targetId === draggedId) return false;
  if (targetId === 'root') return true;
  const target = map[targetId]?.item;
  if (target?.type === 'node' && target.kind === 'separator') return false;
  return !isDescendant(map, draggedId, targetId);
}

// A folded separator hides every same-level sibling after it up to the next
// separator, plus their descendants.
function hiddenByFolds(map: TreeMap, folded: ReadonlySet<string>): Set<string> {
  const hidden = new Set<string>();
  if (folded.size === 0) return hidden;

  const parentOf: Record<string, string> = {};
  for (const [pid, entry] of Object.entries(map)) {
    for (const childId of entry.children) parentOf[childId] = pid;
  }

  for (const sepId of folded) {
    const parentId = parentOf[sepId];
    if (!parentId) continue;
    const siblings = map[parentId].children;
    const start = siblings.indexOf(sepId);
    for (let j = start + 1; j < siblings.length; j++) {
      if (isSeparatorId(map, siblings[j])) break;
      const stack = [siblings[j]];
      while (stack.length) {
        const x = stack.pop() as string;
        hidden.add(x);
        stack.push(...(map[x]?.children ?? []));
      }
    }
  }
  return hidden;
}

// The library listens on the whole tree, so its keys would also fire from a
// row's buttons and rename field.
const rowHotkeysFeature: FeatureImplementation = {
  ...hotkeysCoreFeature,
  onTreeMount: (tree, element) => {
    hotkeysCoreFeature.onTreeMount?.(tree, element);
    const data = tree.getDataRef<HotkeysCoreDataRef>().current;
    const handleKeyDown = data.keydownHandler;
    if (!handleKeyDown) return;
    element.removeEventListener('keydown', handleKeyDown);
    data.keydownHandler = (e) => {
      if (
        e.target instanceof Element &&
        e.target.getAttribute('role') === 'treeitem'
      ) {
        handleKeyDown(e);
      }
    };
    element.addEventListener('keydown', data.keydownHandler);
  },
};

function isKeyboardMove(tree: TreeInstance<OutlineTreeData>): boolean {
  const { assistiveDndState } = tree.getState();
  return (
    assistiveDndState === AssistiveDndState.Started ||
    assistiveDndState === AssistiveDndState.Dragging
  );
}

export interface OutlineTreeHandle {
  expandNode: (id: string) => void;
  /** Back to the order in `nodes`, dropping moves that weren't saved. */
  revertMoves: () => void;
}

interface OutlineTreeProps {
  nodes: OutlineNode[];
  callbacks: OutlineTreeCallbacks;
  activeItemId?: string;
  ref?: Ref<OutlineTreeHandle>;
}

// Sized so the guide line lands under the parent chevron's centre (21px into a
// folder row) yet stays outside the nested rows, 4px clear of their edge.
const INDENT = 26;
const GUIDE_INSET = 5;

const itemStyleCache: Record<number, CSSProperties> = {};
const getItemStyle = (level: number): CSSProperties => {
  if (!itemStyleCache[level]) {
    itemStyleCache[level] = { paddingLeft: `${level * INDENT}px` };
  }
  return itemStyleCache[level];
};

const guideStyleCache: Record<number, CSSProperties> = {};
const getGuideStyle = (depth: number): CSSProperties => {
  if (!guideStyleCache[depth]) {
    guideStyleCache[depth] = {
      left: `${depth * INDENT - GUIDE_INSET}px`,
    };
  }
  return guideStyleCache[depth];
};

// headless-tree renders a flat list, not nested DOM, so each row draws its own
// segment of every ancestor's guide line; stacked, they read as one line.
function IndentGuides({ level }: { level: number }) {
  if (level < 1) return null;
  return (
    <>
      {Array.from({ length: level }, (_, i) => (
        <span
          key={i}
          aria-hidden
          style={getGuideStyle(i + 1)}
          className="pointer-events-none absolute inset-y-0 w-px bg-sidebar-border"
        />
      ))}
    </>
  );
}

export function OutlineTree({
  nodes,
  callbacks,
  activeItemId,
  ref,
}: OutlineTreeProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  const hintId = useId();
  const [moveResult, setMoveResult] = useState('');
  const externalData = useMemo(() => buildTreeMap(nodes), [nodes]);

  const [store] = useState(() => createTreeStore(externalData));

  useEffect(() => {
    store.set(externalData);
  }, [externalData, store]);

  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot);

  const callbacksRef = useRef(callbacks);
  useEffect(() => {
    callbacksRef.current = callbacks;
  }, [callbacks]);

  const [folded, setFolded] = useState<ReadonlySet<string>>(() => new Set());
  const toggleFold = useCallback((sepId: string) => {
    setFolded((prev) => {
      const next = new Set(prev);
      if (next.has(sepId)) next.delete(sepId);
      else next.add(sepId);
      return next;
    });
  }, []);

  // Prune folds whose separator is gone, during render rather than in an
  // effect (React's "adjust state when a prop changes" pattern).
  const [foldedFor, setFoldedFor] = useState(externalData);
  if (foldedFor !== externalData) {
    setFoldedFor(externalData);
    setFolded((prev) => {
      let changed = false;
      const next = new Set<string>();
      for (const id of prev) {
        if (externalData[id]) next.add(id);
        else changed = true;
      }
      return changed ? next : prev; // same ref ⇒ React bails out, no extra render
    });
  }

  const hidden = useMemo(
    () => hiddenByFolds(snapshot, folded),
    [snapshot, folded]
  );

  const titleOf = useCallback(
    (id: string) => {
      const item = store.getSnapshot()[id]?.item;
      return item?.type === 'node' ? item.title : t('outline.draft');
    },
    [store, t]
  );

  const applyMove = useCallback(
    (id: string, parentId: string, children: string[]) => {
      const map = store.getSnapshot();
      const oldParentId = parentIdOf(map, id);
      if (oldParentId && oldParentId !== parentId) {
        store.mutateChildren(
          oldParentId,
          map[oldParentId].children.filter((child) => child !== id)
        );
      }
      store.mutateChildren(parentId, children);

      // A move into a folded run, or of a folded separator, would make rows
      // vanish.
      const separators = separatorsOver(store.getSnapshot(), id);
      setFolded((prev) => {
        if (!separators.some((separator) => prev.has(separator))) return prev;
        const next = new Set(prev);
        for (const separator of separators) next.delete(separator);
        return next;
      });

      setMoveResult(
        t('outline.moved', {
          title: titleOf(id),
          position: children.indexOf(id) + 1,
          total: children.length,
          parent: titleOf(parentId),
        })
      );
      callbacksRef.current.onMoveNode(
        id,
        parentId === 'root' ? null : parentId,
        children.map((child, position) => ({ id: child, position }))
      );
    },
    [store, t, titleOf]
  );

  const cancelKeyboardMove = (tree: TreeInstance<OutlineTreeData>) => {
    const dragged = tree.getState().dnd?.draggedItems?.[0];
    tree.stopKeyboardDrag();
    // The library focuses each drop target on the way.
    dragged?.setFocused();
    setMoveResult(t('outline.moveCancelled'));
  };

  const tree = useTree<OutlineTreeData>({
    rootItemId: 'root',
    dataLoader: {
      getItem: (id) =>
        store.getSnapshot()[id]?.item ?? ({ type: 'root' } as OutlineTreeData),
      // Without the folded rows, or arrow keys and drops would land on them.
      getChildren: (id) =>
        (store.getSnapshot()[id]?.children ?? []).filter(
          (child) => !hidden.has(child)
        ),
    },
    isItemFolder: (item) => {
      const d = item.getItemData();
      return d.type !== 'node' || d.kind !== 'separator';
    },
    getItemName: (item) => {
      const d = item.getItemData();
      return d.type === 'node' ? d.title : '';
    },
    indent: INDENT,
    canReorder: true,
    draggedItemOverwritesSelection: true,
    canDrop: (
      items: ItemInstance<OutlineTreeData>[],
      target: DragTarget<OutlineTreeData>
    ) =>
      canDropInto(
        store.getSnapshot(),
        String(items[0]?.getId() ?? ''),
        String(target.item.getId())
      ),
    onDrop: async (
      items: ItemInstance<OutlineTreeData>[],
      target: DragTarget<OutlineTreeData>
    ) => {
      const draggedId = String(items[0].getId());
      const newParentId = String(target.item.getId());
      applyMove(
        draggedId,
        newParentId,
        childrenAfterDrop(
          store.getSnapshot()[newParentId]?.children ?? [],
          hidden,
          draggedId,
          isOrderedDragTarget(target) ? target.insertionIndex : undefined
        )
      );
      // Focus follows a keyboard drop, so the row has to be on screen.
      if (isKeyboardMove(tree) && !target.item.isExpanded()) {
        target.item.expand();
      }
    },
    hotkeys: {
      cancelDrag: {
        hotkey: 'Escape',
        preventDefault: true,
        isEnabled: (tree) => !!tree.getState().dnd,
        handler: (e, tree) => {
          e.stopPropagation();
          cancelKeyboardMove(tree);
        },
      },
    },
    features: [
      syncDataLoaderFeature,
      rowHotkeysFeature,
      dragAndDropFeature,
      keyboardDragAndDropFeature,
    ],
  });

  // A ref keeps `handleRowToggle` stable; closing over `tree` directly would
  // defeat OutlineRow's memo.
  const treeInstRef = useRef(tree);
  useEffect(() => {
    treeInstRef.current = tree;
  });

  const handleRowToggle = useCallback(
    (rowId: string, isSeparator: boolean) => {
      if (isSeparator) {
        toggleFold(rowId);
        return;
      }
      const inst = treeInstRef.current.getItemInstance(rowId);
      if (!inst) return;
      if (inst.isExpanded()) inst.collapse();
      else inst.expand();
    },
    [toggleFold]
  );

  const handleMove = useCallback(
    (id: string, direction: -1 | 1) => {
      const map = store.getSnapshot();
      const parentId = parentIdOf(map, id);
      if (!parentId) return;
      const children = childrenAfterStep(
        map[parentId].children,
        hidden,
        id,
        direction
      );
      if (!children) return;
      applyMove(id, parentId, children);
      treeInstRef.current.getItemInstance(id).setFocused();
      treeInstRef.current.updateDomFocus();
    },
    [store, hidden, applyMove]
  );

  const getMoveDestinations = useCallback(
    (id: string) => moveDestinations(store.getSnapshot(), id),
    [store]
  );

  const handleMoveTo = useCallback(
    (id: string, parentId: string) => {
      const map = store.getSnapshot();
      // The outline can change while the menu is open.
      if (!map[id] || !map[parentId] || !canDropInto(map, id, parentId)) return;
      applyMove(
        id,
        parentId,
        childrenAfterDrop(map[parentId].children, hidden, id, undefined)
      );
      const inst = treeInstRef.current;
      for (const folderId of foldersAround(store.getSnapshot(), id)) {
        const folder = inst.getItemInstance(folderId);
        if (!folder.isExpanded()) folder.expand();
      }
      inst.getItemInstance(id).setFocused();
      inst.updateDomFocus();
    },
    [store, hidden, applyMove]
  );

  const { expandedItems } = tree.getState();
  useEffect(() => {
    tree.rebuildTree();
    // Only the focused row is in the tab order, so losing it would make the
    // whole tree unreachable. Null means the first row.
    const { focusedItem } = tree.getState();
    if (
      focusedItem &&
      !tree.getItems().some((item) => item.getId() === focusedItem)
    ) {
      tree.applySubStateUpdate('focusedItem', null);
    }
  }, [tree, snapshot, hidden, expandedItems]);

  useEffect(() => {
    for (const id of ancestorIds(nodes, activeItemId)) {
      tree.getItemInstance(id)?.expand();
    }
  }, [externalData, activeItemId]); // eslint-disable-line react-hooks/exhaustive-deps

  useImperativeHandle(ref, () => ({
    expandNode: (id: string) => tree.getItemInstance(id)?.expand(),
    revertMoves: () => {
      store.set(externalData);
      setMoveResult('');
    },
  }));

  const dragTarget = tree.getDragTarget();
  const draggedItems = tree.getState().dnd?.draggedItems;
  const showDragLine =
    !!dragTarget &&
    !!draggedItems?.length &&
    canDropInto(
      snapshot,
      String(draggedItems[0].getId()),
      String(dragTarget.item.getId())
    );

  const moveStatus = () => {
    const draggedId = draggedItems?.[0]?.getId();
    if (!draggedId || !dragTarget || !isKeyboardMove(tree)) return moveResult;
    if (tree.getState().assistiveDndState === AssistiveDndState.Started) {
      return t('outline.moveStarted', { title: titleOf(draggedId) });
    }
    const parentId = dragTarget.item.getId();
    const parent = titleOf(parentId);
    if (!isOrderedDragTarget(dragTarget)) {
      return t('outline.moveInside', { parent });
    }
    const children = childrenAfterDrop(
      snapshot[parentId]?.children ?? [],
      hidden,
      draggedId,
      dragTarget.insertionIndex
    );
    return t('outline.movePosition', {
      position: children.indexOf(draggedId) + 1,
      total: children.length,
      parent,
    });
  };

  return (
    <>
      <div
        {...tree.getContainerProps(t('outline.draft'))}
        aria-describedby={hintId}
        onBlur={() => {
          if (tree.getState().dnd && isKeyboardMove(tree)) {
            cancelKeyboardMove(tree);
          }
        }}
        className="relative outline-none"
      >
        {showDragLine && (
          <div
            style={tree.getDragLineStyle()}
            className="pointer-events-none absolute z-10 h-0.5 rounded-full bg-accent-foreground"
          />
        )}
        {tree.getItems().map((item) => {
          const data = item.getItemData();
          const id = String(item.getId());
          const { level, posInSet, setSize } = item.getItemMeta();

          if (data.type !== 'node') return null;
          if (hidden.has(id)) return null;

          const isSeparator = data.kind === 'separator';
          const isOpen = isSeparator ? !folded.has(id) : item.isExpanded();
          const activate = () =>
            isSeparator ? toggleFold(id) : callbacks.onOpenNode(id);

          return (
            <div
              key={id}
              {...item.getProps()}
              role="treeitem"
              tabIndex={item.isFocused() ? 0 : -1}
              aria-label={
                isSeparator
                  ? data.title
                  : t('outline.rowName', {
                      title: data.title,
                      count: data.wordCount,
                      words: format.number(data.wordCount),
                    })
              }
              aria-selected={false}
              aria-expanded={
                isSeparator || snapshot[id]?.children.length
                  ? isOpen
                  : undefined
              }
              onClick={activate}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' || e.target !== e.currentTarget) return;
                e.preventDefault();
                activate();
              }}
              style={getItemStyle(level)}
              className={cn(
                'group/item relative outline-none',
                item.isUnorderedDragTarget() &&
                  'rounded-lg ring-2 ring-ring ring-inset'
              )}
            >
              <IndentGuides level={level} />
              <OutlineRow
                id={data.id}
                title={data.title}
                kind={data.kind}
                status={data.status}
                wordCount={data.wordCount}
                descendantCount={countDescendants(snapshot, id)}
                isOpen={isOpen}
                isActive={activeItemId === data.id}
                isFirst={posInSet === 0}
                isLast={posInSet === setSize - 1}
                onRename={callbacks.onRenameNode}
                onDelete={callbacks.onDeleteNode}
                onAddChild={callbacks.onAddChild}
                onSetStatus={callbacks.onSetStatus}
                onOpenDetails={callbacks.onOpenDetails}
                onMove={handleMove}
                onMoveTo={handleMoveTo}
                getMoveDestinations={getMoveDestinations}
                onToggle={handleRowToggle}
              />
            </div>
          );
        })}
      </div>
      <p id={hintId} className="sr-only">
        {t('outline.moveHint')}
      </p>
      <p role="status" className="sr-only">
        {moveStatus()}
      </p>
    </>
  );
}
