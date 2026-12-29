import { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@ui/components/icon/icon';
import { Button } from '@ui/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@ui/components/ui/dropdown-menu';
import { cn } from '@ui/lib/utils';
import type { PlotDragType } from '@web/features/plot/lib/plot-dnd';
import { InlineNameInput } from '@web/features/plot/components/board/inline-name-input';
import {
  ReorderHandle,
  useReorderSortable,
} from '@web/features/plot/components/board/reorder-handle';
import {
  PLOTLINE_COLORS,
  PLOTLINE_COLOR_DOT_CLASS,
  PLOTLINE_COLOR_LABELS,
} from '@web/features/plot/constants/plot.constants';
import type { Plotline, PlotlineColor } from '@web/features/plot/plot.types';
import { SubmenuContent } from '@web/shared/components/submenu-content';

interface PlotlineLabelProps {
  plotline: Plotline;
  // Cards block the delete (ON DELETE RESTRICT) until they can be unassigned.
  cardCount: number;
  editable: boolean;
  isFirst: boolean;
  isLast: boolean;
  onRename: (name: string) => void;
  onColorChange: (color: PlotlineColor) => void;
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
  'group-hover/label:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100 pointer-coarse:opacity-100';

export function PlotlineLabel({
  plotline,
  cardCount,
  editable,
  isFirst,
  isLast,
  onRename,
  onColorChange,
  onMove,
  onDelete,
  dragType,
  isDropTarget,
  className,
}: PlotlineLabelProps) {
  const { t } = useTranslation();
  const [isRenaming, setIsRenaming] = useState(false);
  // Rename waits for the menu to finish closing: its focus restore to the
  // trigger would otherwise blur the new input and commit at once.
  const renamePendingRef = useRef(false);
  const deleteHintId = useId();
  const { isDragging, containerProps, handleProps } = useReorderSortable({
    id: plotline.id,
    type: 'plotline',
    editable,
    dragType,
    paused: isRenaming,
  });

  return (
    <div
      {...containerProps}
      role="rowheader"
      className={cn(
        'group/label flex min-h-24 items-start gap-2 border-b border-border bg-background py-3 pr-3',
        isDragging && 'opacity-40',
        isDropTarget && 'bg-accent outline-2 -outline-offset-2 outline-ring',
        className
      )}
    >
      {editable && (
        // In the scroller's left gutter, so the hidden handle takes no room
        // from the name.
        <ReorderHandle
          {...handleProps}
          name={plotline.name}
          className={cn(TRIGGER, 'absolute top-2.5 -left-8')}
        />
      )}
      <span
        aria-hidden
        className={cn(
          'mt-1.25 size-3 shrink-0 rounded-full',
          PLOTLINE_COLOR_DOT_CLASS[plotline.color]
        )}
      />
      {isRenaming ? (
        <InlineNameInput
          name={plotline.name}
          label={t('plot.plotlineName')}
          onCommit={onRename}
          onDone={() => setIsRenaming(false)}
          className="-ml-1 flex-1"
        />
      ) : (
        <span className="min-w-0 flex-1 text-sm font-medium break-words text-foreground">
          {plotline.name}
        </span>
      )}
      {editable && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t('plot.actionsFor', { name: plotline.name })}
              className={TRIGGER}
            >
              <Icon name="moreHorizontal" decorative />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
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
            <DropdownMenuSub>
              <DropdownMenuSubTrigger className="gap-2">
                <Icon name="palette" decorative />
                {t('plot.color.label')}
              </DropdownMenuSubTrigger>
              <SubmenuContent className="w-36">
                <DropdownMenuRadioGroup
                  value={plotline.color}
                  onValueChange={(color) =>
                    onColorChange(color as PlotlineColor)
                  }
                >
                  {PLOTLINE_COLORS.map((color) => (
                    <DropdownMenuRadioItem key={color} value={color}>
                      <span
                        aria-hidden
                        className={cn(
                          'size-3 shrink-0 rounded-full',
                          PLOTLINE_COLOR_DOT_CLASS[color]
                        )}
                      />
                      {t(PLOTLINE_COLOR_LABELS[color])}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </SubmenuContent>
            </DropdownMenuSub>
            <DropdownMenuItem disabled={isFirst} onSelect={() => onMove(-1)}>
              <Icon name="arrowUp" decorative />
              {t('plot.moveUp')}
            </DropdownMenuItem>
            <DropdownMenuItem disabled={isLast} onSelect={() => onMove(1)}>
              <Icon name="arrowDown" decorative />
              {t('plot.moveDown')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              disabled={cardCount > 0}
              aria-describedby={cardCount > 0 ? deleteHintId : undefined}
              onSelect={onDelete}
            >
              <Icon name="trash" decorative />
              {t('plot.deletePlotline')}
            </DropdownMenuItem>
            {cardCount > 0 && (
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
