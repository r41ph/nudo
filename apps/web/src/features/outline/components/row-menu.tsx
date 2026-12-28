import { memo, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '@ui/components/icon/icon';
import { Button } from '@ui/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@ui/components/ui/dropdown-menu';
import { StatusMenuItems } from '@web/shared/components/status-menu';
import type { NodeKind, NodeStatus } from '@web/shared/types/outline.types';

const ITEM =
  'h-[30px] gap-[9px] rounded-md px-[9px] py-0 text-[12.5px] [&_svg]:size-3.5';

const TRIGGER =
  'h-6.5 w-6 shrink-0 rounded-md p-0 text-muted-foreground hover:cursor-pointer ' +
  'hover:text-accent-foreground data-[state=open]:text-accent-foreground [&_svg]:size-3.5';

// Same fix as ACCOUNT_SUBMENU_SURFACE: this menu and submenu need 436px.
const SUBMENU = 'w-40 rounded-lg p-[5px] max-[436px]:ml-[calc(100vw-436px)]';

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
  onDelete: () => void;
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
  const pendingRef = useRef<'rename' | 'details' | -1 | 1 | null>(null);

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
        onMove(pending);
      }
    },
    [onRename, onOpenDetails, onMove]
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
              <DropdownMenuSubContent className={SUBMENU}>
                <StatusMenuItems status={status} onChange={onSetStatus} />
              </DropdownMenuSubContent>
            </DropdownMenuSub>

            {/* Documents too: adding inside one is how it becomes a container. */}
            <DropdownMenuSub>
              <DropdownMenuSubTrigger className={ITEM}>
                <Icon name="plus" decorative />
                {t('outline.menuNewInside')}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className={SUBMENU}>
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
              </DropdownMenuSubContent>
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
