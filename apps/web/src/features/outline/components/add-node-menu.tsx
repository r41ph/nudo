import { memo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '@ui/components/icon/icon';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@ui/components/ui/dropdown-menu';
import type { NodeKind } from '@web/shared/types/outline.types';

const KIND_META: { kind: NodeKind; icon: IconName }[] = [
  { kind: 'document', icon: 'fileText' },
  { kind: 'folder', icon: 'folder' },
  { kind: 'separator', icon: 'minus' },
];

interface AddNodeMenuProps {
  trigger: ReactNode;
  onAdd: (kind: NodeKind) => void;
  align?: 'start' | 'end';
}

export const AddNodeMenu = memo(function AddNodeMenu({
  trigger,
  onAdd,
  align = 'start',
}: AddNodeMenuProps) {
  const { t } = useTranslation();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent
        align={align}
        className="w-44"
        onClick={(e) => e.stopPropagation()}
      >
        {KIND_META.map(({ kind, icon }) => (
          <DropdownMenuItem
            key={kind}
            onSelect={() => onAdd(kind)}
            className="gap-2.5"
          >
            <Icon
              name={icon}
              decorative
              className="size-4 text-muted-foreground"
            />
            <span className="text-[13px]">{t(`outline.kind.${kind}`)}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
});
