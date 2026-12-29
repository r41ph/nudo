import { describe, expect, it } from 'vitest';
import { submenuOffset } from '@web/shared/components/submenu-content';

describe('submenuOffset', () => {
  it.each([
    ['right', { left: 10, right: 200 }, 640],
    ['left', { left: 300, right: 480 }, 500],
  ])(
    'leaves the submenu beside its parent with room on the %s',
    (_side, parentMenu, screenWidth) => {
      expect(submenuOffset(parentMenu, 208, screenWidth)).toBe(0);
    }
  );

  it('overlaps the parent just enough to fit when neither side has room', () => {
    const parentMenu = { left: 112, right: 288 };
    const offset = submenuOffset(parentMenu, 208, 320);
    expect(parentMenu.right + offset + 208).toBe(312);
  });
});
