import { useTranslation } from 'react-i18next';
import { Icon } from '@ui/components/icon/icon';
import {
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from '@ui/components/ui/dropdown-menu';
import { useSetLocale } from '@web/features/language/hooks/use-set-locale';
import { useUserLocale } from '@web/features/language/hooks/use-user-locale';
import { SUPPORTED_LOCALES, type Locale } from '@web/shared/lib/locale';

// Not translated: each language is named in itself, so its readers can find it.
const LANGUAGE_NAMES = {
  'en-GB': 'English',
  'es-ES': 'Español',
} satisfies Record<Locale, string>;

// Radio values are strings, so null needs a stand-in.
const BROWSER_DEFAULT = 'browser';

interface LanguageSubmenuViewProps {
  choice: string | null | undefined;
  onSelect: (locale: Locale | null) => void;
  itemClassName?: string;
}

export function LanguageSubmenuView({
  choice,
  onSelect,
  itemClassName = '',
}: LanguageSubmenuViewProps) {
  const { t } = useTranslation();
  const selected =
    SUPPORTED_LOCALES.find((locale) => locale === choice) ?? BROWSER_DEFAULT;
  const options = [
    { value: BROWSER_DEFAULT, label: t('language.browserDefault') },
    ...SUPPORTED_LOCALES.map((locale) => ({
      value: locale,
      label: LANGUAGE_NAMES[locale],
      lang: locale,
    })),
  ];

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger
        className={`${itemClassName} hover:cursor-pointer data-[state=open]:bg-sidebar-accent data-[state=open]:text-foreground`}
      >
        <Icon name="languages" decorative />
        {t('language.menuLabel')}
      </DropdownMenuSubTrigger>
      {/* Radix never moves a submenu back over its parent, so below 516px, where
          both fit side by side, it would run off the screen. */}
      <DropdownMenuSubContent className="w-[240px] rounded-xl border-border bg-popover p-1.5 max-[516px]:ml-[calc(100vw-516px)]">
        <DropdownMenuRadioGroup
          value={selected}
          onValueChange={(value) =>
            onSelect(
              SUPPORTED_LOCALES.find((locale) => locale === value) ?? null
            )
          }
        >
          {options.map(({ label, ...option }) => (
            <DropdownMenuRadioItem
              key={option.value}
              {...option}
              // Swaps shadcn's dot for a check, as in the Projects submenu.
              className={`${itemClassName} hover:cursor-pointer [&>span:first-child]:hidden`}
            >
              <Icon
                name="check"
                decorative
                className={option.value === selected ? '' : 'invisible'}
              />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

export function LanguageSubmenu({
  itemClassName,
}: Pick<LanguageSubmenuViewProps, 'itemClassName'>) {
  const { choice } = useUserLocale();
  const { mutate } = useSetLocale();

  return (
    <LanguageSubmenuView
      choice={choice}
      onSelect={(locale) => mutate(locale)}
      itemClassName={itemClassName}
    />
  );
}
