import { useRef, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@ui/lib/utils';
import {
  PLOTLINE_COLOR_VAR,
  PLOT_MINIMAP_MARK_MIN_HEIGHT,
  PLOT_MINIMAP_MARK_MIN_WIDTH,
  PLOT_MINIMAP_MAX_HEIGHT,
  PLOT_MINIMAP_WIDTH,
} from '@web/features/plot/constants/plot.constants';
import { usePlotEditable } from '@web/features/plot/hooks/use-plot-editable';
import {
  minimapSignature,
  usePlotMinimap,
  usePlotMinimapFrame,
  usePlotMinimapKeys,
  usePlotMinimapPointer,
  usePlotMinimapValue,
  usePlotMinimapWheel,
} from '@web/features/plot/hooks/use-plot-minimap';
import { markRect, minimapScale } from '@web/features/plot/lib/plot-minimap';
import type { Plot, PlotlineColor } from '@web/features/plot/plot.types';

// The box is w-fit around the miniature, so PLOT_MINIMAP_WIDTH is its widest:
// the miniature's limit is that minus px-3 and the 1px border on each side.
const INNER_WIDTH = PLOT_MINIMAP_WIDTH - 2 * 12 - 2 * 1;

interface PlotMinimapProps {
  containerRef: RefObject<HTMLElement | null>;
  scrollContainerId: string;
  gridRef: RefObject<HTMLElement | null>;
  // The visible plot, as the board renders it.
  plot: Plot;
  // A card, beat or plotline drag is in progress.
  dragging: boolean;
}

export function PlotMinimap({
  containerRef,
  scrollContainerId,
  gridRef,
  plot,
  dragging,
}: PlotMinimapProps) {
  const { t } = useTranslation();
  const editable = usePlotEditable();
  const snapshot = usePlotMinimap(
    containerRef,
    gridRef,
    minimapSignature(plot, editable)
  );
  const boxRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const layout = snapshot?.layout ?? null;
  const scale = layout
    ? minimapScale(layout, INNER_WIDTH, PLOT_MINIMAP_MAX_HEIGHT)
    : 0;
  usePlotMinimapFrame(containerRef, frameRef, layout, scale);
  const pointer = usePlotMinimapPointer(containerRef, frameRef, layout, scale);
  usePlotMinimapWheel(containerRef, boxRef, layout !== null);
  const onKeyDown = usePlotMinimapKeys(containerRef, snapshot);
  const value = usePlotMinimapValue(containerRef, snapshot);
  if (!snapshot || !layout) return null;

  const plotlineColors = new Map(plot.plotlines.map((p) => [p.id, p.color]));
  const cardColors = new Map<string, PlotlineColor | undefined>(
    plot.cards.map((c) => [c.id, plotlineColors.get(c.plotlineId ?? '')])
  );

  return (
    <div
      ref={boxRef}
      data-testid="plot-minimap"
      className={cn(
        'absolute right-6 bottom-5 z-30 w-fit rounded-lg border border-border bg-popover px-3 py-2.5 shadow-lg select-none dark:border-foreground/15 dark:bg-[color-mix(in_oklab,var(--card),var(--foreground)_10%)] dark:shadow-black/45',
        // Keeps drops possible under the minimap.
        dragging && 'pointer-events-none opacity-40'
      )}
      style={{
        marginRight: snapshot.scrollbar.right,
        marginBottom: snapshot.scrollbar.bottom,
      }}
    >
      {/* touch-none: a touch drag moves the frame instead of panning. */}
      <div className="relative w-fit touch-none" {...pointer}>
        <div
          data-testid="plot-minimap-miniature"
          aria-hidden
          className="relative"
          style={{
            width: layout.regionWidth * scale,
            height: layout.regionHeight * scale,
          }}
        >
          {snapshot.marks.map(({ cardId, rect }) => {
            const color = cardColors.get(cardId);
            if (!color) return null;
            const mark = markRect(
              rect,
              scale,
              PLOT_MINIMAP_MARK_MIN_WIDTH,
              PLOT_MINIMAP_MARK_MIN_HEIGHT
            );
            return (
              <div
                key={cardId}
                data-testid="plot-minimap-mark"
                className="absolute rounded-[1px] opacity-55 dark:opacity-80"
                style={{
                  left: mark.x,
                  top: mark.y,
                  width: mark.width,
                  height: mark.height,
                  backgroundColor: PLOTLINE_COLOR_VAR[color],
                }}
              />
            );
          })}
        </div>
        {/* Not inside the aria-hidden miniature: the frame is the accessible
            control. */}
        {/* A styled div: no UI component is a two-axis scroll control. A
            slider, so that screen readers pass it the arrow keys and announce
            each new value; the text gives both axes. */}
        <div
          ref={frameRef}
          data-testid="plot-minimap-frame"
          tabIndex={0}
          role="slider"
          aria-roledescription={t('plot.minimap.role')}
          aria-label={t('plot.minimap.label')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={value.percent}
          aria-valuetext={value.text}
          aria-controls={scrollContainerId}
          onKeyDown={onKeyDown}
          className="absolute top-0 left-0 cursor-grab rounded-[3px] bg-foreground/8 outline-foreground/60 hover:outline-[1.5px] focus-visible:outline-[1.5px] data-dragging:cursor-grabbing data-dragging:outline-[1.5px] dark:bg-foreground/10"
        />
      </div>
    </div>
  );
}
