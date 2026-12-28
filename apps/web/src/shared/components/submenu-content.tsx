import { type ComponentProps, useCallback, useState } from 'react';
import { DropdownMenuSubContent } from '@ui/components/ui/dropdown-menu';

const SCREEN_MARGIN = 8;

/** How far a submenu has to overlap its parent menu to stay on screen. */
export function submenuOffset(
  parentMenu: { left: number; right: number },
  width: number,
  screenWidth: number
): number {
  const needed = width + SCREEN_MARGIN;
  const roomOnRight = screenWidth - parentMenu.right;
  if (roomOnRight >= needed || parentMenu.left >= needed) return 0;
  return roomOnRight - needed;
}

// Radix flips a submenu to the other side but never overlaps its parent, so on
// a phone, where neither side has room, it runs off the screen.
export function SubmenuContent(
  props: Omit<ComponentProps<typeof DropdownMenuSubContent>, 'sideOffset'>
) {
  const [sideOffset, setSideOffset] = useState(0);

  const measure = useCallback((content: HTMLDivElement | null) => {
    const trigger = document.getElementById(
      content?.getAttribute('aria-labelledby') ?? ''
    );
    // The wrapper, because the menu inside it is still scaled down while its
    // opening animation runs.
    const parentMenu = trigger?.closest('[data-radix-popper-content-wrapper]');
    if (!content || !parentMenu) return;
    setSideOffset(
      submenuOffset(
        parentMenu.getBoundingClientRect(),
        content.offsetWidth,
        document.documentElement.clientWidth
      )
    );
  }, []);

  return (
    <DropdownMenuSubContent {...props} ref={measure} sideOffset={sideOffset} />
  );
}
