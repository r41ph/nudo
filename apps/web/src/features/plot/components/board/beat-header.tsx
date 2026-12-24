import { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@ui/components/icon/icon';
import { Button } from '@ui/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@ui/components/ui/dropdown-menu';
import { cn } from '@ui/lib/utils';
import type { PlotDragType } from '@web/features/plot/lib/plot-dnd';
import { InlineNameInput } from '@web/features/plot/components/board/inline-name-input';
import {
  ReorderHandle,
  useReorderSortable,
} from '@web/features/plot/components/board/reorder-handle';
import type { PlotBeat } from '@web/features/plot/plot.types';

interface BeatHeaderProps {
  beat: PlotBeat;
  editable: boolean;
  // Cards block the delete (ON DELETE RESTRICT) until they can be unassigned.
  hasCards: boolean;
  isFirst: boolean;
  isLast: boolean;
  onRename: (name: string) => void;
  onMove: (delta: -1 | 1) => void;
  onDelete: () => void;
  dragType: PlotDragType | null;
  isDropTarget: boolean;
  className?: string;
}

// Opacity rather than `hidden` so the trigger stays in the tab order; touch
// screens have no hover to reveal it.
const TRIGGER =
  'size-6 shrink-0 text-muted-foreground opacity-0 transition-opacity ' +
  'group-hover/header:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100 pointer-coarse:opacity-100';

export function BeatHeader({
  beat,
  editable,
  hasCards,
  isFirst,
  isLast,
  onRename,
  onMove,
  onDelete,
  dragType,
  isDropTarget,
  className,
}: BeatHeaderProps) {
  const { t } = useTranslation();
  const [isRenaming, setIsRenaming] = useState(false);
  // Rename waits for the menu to finish closing: its focus restore to the
  // trigger would otherwise blur the new input and commit at once.
  const renamePendingRef = useRef(false);
  const deleteHintId = useId();
  const { isDragging, containerProps, handleProps } = useReorderSortable({
    id: beat.id,
    type: 'beat',
    editable,
    dragType,
    paused: isRenaming,
  });

  return (
    <div
      {...containerProps}
      role="columnheader"
      className={cn(
        'group/header flex items-center gap-2 border-b border-border bg-background px-3 py-2',
        isDragging && 'opacity-40',
        isDropTarget && 'bg-accent outline-2 -outline-offset-2 outline-ring',
        className
      )}
    >
      {isRenaming ? (
        <InlineNameInput
          name={beat.name}
          label={t('plot.beatName')}
          onCommit={onRename}
          onDone={() => setIsRenaming(false)}
          className="-ml-1 flex-1"
        />
      ) : (
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
          {beat.name}
        </span>
      )}
      {editable && (
        <ReorderHandle {...handleProps} name={beat.name} className={TRIGGER} />
      )}
      {editable && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t('plot.actionsFor', { name: beat.name })}
              className={TRIGGER}
            >
              <Icon name="moreHorizontal" decorative />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-48"
            onCloseAutoFocus={(event) => {
              if (!renamePendingRef.current) return;
              renamePendingRef.current = false;
              event.preventDefault();
              setIsRenaming(true);
            }}
          >
            <DropdownMenuItem
              onSelect={() => {
                renamePendingRef.current = true;
              }}
            >
              <Icon name="pencil" decorative />
              {t('plot.rename')}
            </DropdownMenuItem>
            <DropdownMenuItem disabled={isFirst} onSelect={() => onMove(-1)}>
              <Icon name="arrowLeft" decorative />
              {t('plot.moveLeft')}
            </DropdownMenuItem>
            <DropdownMenuItem disabled={isLast} onSelect={() => onMove(1)}>
              <Icon name="arrowRight" decorative />
              {t('plot.moveRight')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              disabled={hasCards}
              aria-describedby={hasCards ? deleteHintId : undefined}
              onSelect={onDelete}
            >
              <Icon name="trash" decorative />
              {t('plot.deleteBeat')}
            </DropdownMenuItem>
            {hasCards && (
              <p
                id={deleteHintId}
                className="px-2 pb-1.5 text-xs text-muted-foreground"
              >
                {t('plot.deletePopulatedHint')}
              </p>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
