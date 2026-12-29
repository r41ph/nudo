import { useRef, useState } from 'react';
import type { ParseKeys } from 'i18next';
import { useAtomValue } from 'jotai';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '@ui/components/icon/icon';
import { Avatar, AvatarFallback } from '@ui/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@ui/components/ui/dropdown-menu';
import { SidebarFooter } from '@ui/components/ui/sidebar';
import { userAtom } from '@web/features/auth/state/auth.store';
import { useLogout } from '@web/features/auth/hooks/use-logout';
import { LanguageSubmenu } from '@web/features/language/components/language-submenu';
import {
  ProjectDialogs,
  ProjectsSubmenu,
  type ProjectDialog,
} from '@web/features/project/components/projects-submenu';
import {
  ACCOUNT_MENU_ITEM,
  SIDEBAR_MENU_SURFACE,
} from '@web/features/sidebar/sidebar.constants';
import { useDarkMode } from '@web/shared/hooks/use-theme';

function initialsFor(displayName: string | null, email: string): string {
  const source = displayName?.trim() || email.split('@')[0];
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  const letters =
    parts.length > 1 ? parts[0][0] + parts[1][0] : source.slice(0, 2);
  return letters.toUpperCase();
}

// Nothing behind these yet; shown so the menu reads as complete. They keep
// full-contrast labels on purpose: dimmed, 13.5px text fails WCAG AA.
const UNWIRED = [
  { labelKey: 'sidebar.settings', icon: 'settings' },
  { labelKey: 'sidebar.trash', icon: 'trash' },
  { labelKey: 'sidebar.help', icon: 'help' },
  { labelKey: 'sidebar.keyboardShortcuts', icon: 'keyboard' },
] as const satisfies ReadonlyArray<{ labelKey: ParseKeys; icon: IconName }>;

function DarkModeItem() {
  const { t } = useTranslation();
  const { isDark, setDark } = useDarkMode();

  return (
    <DropdownMenuCheckboxItem
      checked={isDark}
      onCheckedChange={setDark}
      // Toggling a setting shouldn't dismiss the menu.
      onSelect={(event) => event.preventDefault()}
      className={`${ACCOUNT_MENU_ITEM} hover:cursor-pointer [&>span:first-child]:hidden`}
    >
      <Icon name="moon" decorative />
      {t('sidebar.darkMode')}
      <span
        aria-hidden
        data-state={isDark ? 'checked' : 'unchecked'}
        className="ml-auto inline-flex h-[18px] w-8 shrink-0 items-center rounded-full border border-transparent bg-input p-px transition-colors data-[state=checked]:bg-primary"
      >
        <span
          data-state={isDark ? 'checked' : 'unchecked'}
          className="block size-3.5 rounded-full bg-background shadow-xs transition-transform data-[state=checked]:translate-x-3.5"
        />
      </span>
    </DropdownMenuCheckboxItem>
  );
}

export function SidebarFooterActions() {
  const { t } = useTranslation();
  const { logout } = useLogout();
  const user = useAtomValue(userAtom);
  // Opening a dialog while the menu is still closing loses focus to the
  // menu's trap, so the choice waits for close-autofocus. Focus is back on the
  // account button by then, which is where the dialog returns it.
  const pendingDialog = useRef<ProjectDialog | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [projectDialog, setProjectDialog] = useState<ProjectDialog | null>(
    null
  );

  return (
    <SidebarFooter className="gap-3 p-0">
      {user && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              ref={triggerRef}
              type="button"
              className="group flex h-10 items-center gap-2.5 rounded-lg px-2.5 hover:cursor-pointer hover:bg-row-hover data-[state=open]:bg-sidebar-accent"
            >
              <Avatar aria-hidden className="size-6.5">
                <AvatarFallback className="bg-border text-[11px] font-semibold text-prose">
                  {initialsFor(user.displayName, user.email)}
                </AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1 truncate text-left text-[13.5px] text-prose">
                <span className="sr-only">{t('sidebar.account')}</span>{' '}
                {user.email}
              </span>
              <Icon
                name="chevronDown"
                decorative
                className="size-3.5 shrink-0 text-faint transition-transform group-data-[state=open]:rotate-180"
              />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            side="top"
            sideOffset={6}
            className={`w-[259px] ${SIDEBAR_MENU_SURFACE}`}
            onCloseAutoFocus={() => {
              if (!pendingDialog.current) return;
              setProjectDialog(pendingDialog.current);
              pendingDialog.current = null;
            }}
          >
            <DarkModeItem />
            <ProjectsSubmenu
              onAction={(dialog) => (pendingDialog.current = dialog)}
              itemClassName={ACCOUNT_MENU_ITEM}
            />
            <LanguageSubmenu itemClassName={ACCOUNT_MENU_ITEM} />
            {UNWIRED.map(({ labelKey, icon }) => (
              <DropdownMenuItem
                key={labelKey}
                disabled
                className={ACCOUNT_MENU_ITEM}
              >
                <Icon name={icon} decorative />
                {t(labelKey)}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator className="mx-1.5 my-[7px]" />
            <DropdownMenuItem
              onSelect={logout}
              className={`${ACCOUNT_MENU_ITEM} hover:cursor-pointer`}
            >
              <Icon name="logOut" decorative />
              {t('sidebar.signOut')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <ProjectDialogs
        dialog={projectDialog}
        onClose={() => setProjectDialog(null)}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          triggerRef.current?.focus();
        }}
      />
    </SidebarFooter>
  );
}
