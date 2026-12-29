import { memo, useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '@ui/components/icon/icon';
import { Button } from '@ui/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@ui/components/ui/dropdown-menu';
import { cn } from '@ui/lib/utils';
import type { MoveDestination } from '@web/features/outline/components/outline-tree.types';
import { StatusMenuItems } from '@web/shared/components/status-menu';
import { SubmenuContent } from '@web/shared/components/submenu-content';
import type { NodeKind, NodeStatus } from '@web/shared/types/outline.types';

const ITEM =
  'h-[30px] gap-[9px] rounded-md px-[9px] py-0 text-[12.5px] [&_svg]:size-3.5';

const TRIGGER =
  'h-6.5 w-6 shrink-0 rounded-md p-0 text-muted-foreground hover:cursor-pointer ' +
  'hover:text-accent-foreground data-[state=open]:text-accent-foreground [&_svg]:size-3.5';

const ADD_KINDS: { kind: NodeKind; icon: IconName }[] = [
  { kind: 'document', icon: 'fileText' },
  { kind: 'folder', icon: 'folder' },
  { kind: 'separator', icon: 'minus' },
];

interface RowMenuProps {
  title: string;
  kind: NodeKind;
  status: NodeStatus | null;
  isFirst: boolean;
  isLast: boolean;
  onRename: () => void;
  onOpenDetails: () => void;
  onSetStatus: (status: NodeStatus | null) => void;
  onAddChild: (kind: NodeKind) => void;
  onMove: (direction: -1 | 1) => void;
  onMoveTo: (parentId: string) => void;
  getMoveDestinations: () => MoveDestination[];
  onDelete: () => void;
}

const DESTINATION_PADDING = 9;
const DESTINATION_INDENT = 12;

function MoveToMenu({
  getDestinations,
  onSelect,
}: {
  getDestinations: () => MoveDestination[];
  onSelect: (parentId: string) => void;
}) {
  const { t } = useTranslation();
  // Mounted each time the row menu opens, so the list is up to date.
  const [destinations] = useState(getDestinations);

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger
        disabled={destinations.length === 0}
        className={cn(ITEM, 'data-disabled:opacity-50')}
      >
        <Icon name="folder" decorative />
        {t('outline.moveTo')}
      </DropdownMenuSubTrigger>
      <SubmenuContent className="max-h-(--radix-dropdown-menu-content-available-height) w-52 overflow-y-auto rounded-lg p-[5px]">
        {destinations.map(({ id, title, depth, parentTitle }) => (
          <DropdownMenuItem
            key={id}
            onSelect={() => onSelect(id)}
            // The indent only shows the nesting to people who can see it.
            aria-label={
              title !== null && parentTitle !== null
                ? t('outline.moveToNested', { title, parent: parentTitle })
                : undefined
            }
            style={{
              paddingLeft: DESTINATION_PADDING + depth * DESTINATION_INDENT,
            }}
            className={ITEM}
          >
            <Icon name={title === null ? 'fileText' : 'folder'} decorative />
            <span className="min-w-0 truncate">
              {title ?? t('outline.draft')}
            </span>
          </DropdownMenuItem>
        ))}
      </SubmenuContent>
    </DropdownMenuSub>
  );
}

// Replaces the three hover-only icons that were unreachable by keyboard and
// touch.
export const RowMenu = memo(function RowMenu({
  title,
  kind,
  status,
  isFirst,
  isLast,
  onRename,
  onOpenDetails,
  onSetStatus,
  onAddChild,
  onMove,
  onMoveTo,
  getMoveDestinations,
  onDelete,
}: RowMenuProps) {
  const { t } = useTranslation();

  // These actions move focus somewhere else, and the menu's focus trap would
  // pull it straight back if they ran while the menu is still closing. So they
  // are deferred to close-autofocus.
  //   - Rename suppresses the default restore: focus back on the trigger would
  //     blur the new input and commit an edit the user never made.
  //   - Moving suppresses it too: the tree focuses the moved row.
  //   - Details keeps it: the panel records the trigger as where to return
  //     focus on close, then moves focus into itself.
  const pendingRef = useRef<
    'rename' | 'details' | -1 | 1 | { moveTo: string } | null
  >(null);

  const handleRename = useCallback(() => {
    pendingRef.current = 'rename';
  }, []);

  const handleDetails = useCallback(() => {
    pendingRef.current = 'details';
  }, []);

  const handleCloseAutoFocus = useCallback(
    (event: Event) => {
      const pending = pendingRef.current;
      pendingRef.current = null;
      if (pending === 'rename') {
        event.preventDefault();
        onRename();
      } else if (pending === 'details') {
        onOpenDetails();
      } else if (pending !== null) {
        event.preventDefault();
        if (typeof pending === 'object') onMoveTo(pending.moveTo);
        else onMove(pending);
      }
    },
    [onRename, onOpenDetails, onMove, onMoveTo]
  );

  const isSeparator = kind === 'separator';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t('outline.actionsFor', { title })}
          onClick={(e) => e.stopPropagation()}
          className={TRIGGER}
        >
          <Icon name="moreVertical" decorative />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-44 rounded-lg p-[5px]"
        onClick={(e) => e.stopPropagation()}
        onCloseAutoFocus={handleCloseAutoFocus}
      >
        <DropdownMenuItem onSelect={handleRename} className={ITEM}>
          <Icon name="pencil" decorative />
          {t('outline.menuRename')}
        </DropdownMenuItem>

        {!isSeparator && (
          <>
            <DropdownMenuItem onSelect={handleDetails} className={ITEM}>
              <Icon name="info" decorative />
              {t('outline.menuDetails')}
            </DropdownMenuItem>

            <DropdownMenuSub>
              <DropdownMenuSubTrigger className={ITEM}>
                <Icon name="circleDashed" decorative />
                {t('status.set')}
              </DropdownMenuSubTrigger>
              <SubmenuContent className="w-40 rounded-lg p-[5px]">
                <StatusMenuItems status={status} onChange={onSetStatus} />
              </SubmenuContent>
            </DropdownMenuSub>

            {/* Documents too: adding inside one is how it becomes a container. */}
            <DropdownMenuSub>
              <DropdownMenuSubTrigger className={ITEM}>
                <Icon name="plus" decorative />
                {t('outline.menuNewInside')}
              </DropdownMenuSubTrigger>
              <SubmenuContent className="w-40 rounded-lg p-[5px]">
                {ADD_KINDS.map(({ kind: childKind, icon }) => (
                  <DropdownMenuItem
                    key={childKind}
                    onSelect={() => onAddChild(childKind)}
                    className={ITEM}
                  >
                    <Icon name={icon} decorative />
                    {t(`outline.kind.${childKind}`)}
                  </DropdownMenuItem>
                ))}
              </SubmenuContent>
            </DropdownMenuSub>
          </>
        )}

        <DropdownMenuItem
          disabled={isFirst}
          onSelect={() => {
            pendingRef.current = -1;
          }}
          className={ITEM}
        >
          <Icon name="arrowUp" decorative />
          {t('outline.moveUp')}
        </DropdownMenuItem>

        <DropdownMenuItem
          disabled={isLast}
          onSelect={() => {
            pendingRef.current = 1;
          }}
          className={ITEM}
        >
          <Icon name="arrowDown" decorative />
          {t('outline.moveDown')}
        </DropdownMenuItem>

        <MoveToMenu
          getDestinations={getMoveDestinations}
          onSelect={(parentId) => {
            pendingRef.current = { moveTo: parentId };
          }}
        />

        <DropdownMenuSeparator className="mx-1.5 my-1" />

        <DropdownMenuItem
          variant="destructive"
          onSelect={onDelete}
          className={ITEM}
        >
          <Icon name="trash" decorative />
          {t('outline.menuDelete')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
});
