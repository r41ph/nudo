import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@ui/components/ui/dropdown-menu';
import {
  EmptyStatusDot,
  STATUS_LABEL_KEYS,
  StatusDot,
  StatusMenuItems,
} from '@web/shared/components/status-menu';
import type { NodeStatus } from '@web/shared/types/outline.types';

interface NodeStatusControlProps {
  status: NodeStatus | null;
  onChange: (status: NodeStatus | null) => void;
}

export const NodeStatusControl = memo(function NodeStatusControl({
  status,
  onChange,
}: NodeStatusControlProps) {
  const { t } = useTranslation();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={
            status
              ? t('status.current', { status: t(STATUS_LABEL_KEYS[status]) })
              : t('status.set')
          }
          onClick={(e) => e.stopPropagation()}
          className="flex size-5 shrink-0 items-center justify-center rounded-full hover:cursor-pointer"
        >
          {status ? <StatusDot status={status} /> : <EmptyStatusDot />}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-40"
        onClick={(e) => e.stopPropagation()}
      >
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          {t('status.label')}
        </DropdownMenuLabel>
        <StatusMenuItems status={status} onChange={onChange} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
});
