// Radix never moves a submenu back over its parent, so below 516px, where both
// fit side by side, it would run off the screen. The margin pulls it back.
export const ACCOUNT_SUBMENU_SURFACE =
  'w-[240px] rounded-xl border-border bg-popover p-1.5 ' +
  'max-[516px]:ml-[calc(100vw-516px)]';
