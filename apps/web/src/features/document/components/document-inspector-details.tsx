import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@ui/components/icon/icon';
import { Button } from '@ui/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@ui/components/ui/dropdown-menu';
import { Input } from '@ui/components/ui/input';
import { Label } from '@ui/components/ui/label';
import { Textarea } from '@ui/components/ui/textarea';
import {
  INSPECTOR_AUTOFOCUS_ATTR,
  POV_MAX,
} from '@web/features/document/constants/inspector.constants';
import type { DocumentDetails } from '@web/features/document/document.types';
import type { DocumentDetailsSave } from '@web/features/document/hooks/use-document-details-save';
import { usePovSuggestions } from '@web/features/document/hooks/use-pov-suggestions';
import {
  EmptyStatusDot,
  STATUS_LABEL_KEYS,
  StatusDot,
  StatusMenuItems,
} from '@web/shared/components/status-menu';

const FIELD = 'flex flex-col gap-2';
const LABEL = 'text-[12px] font-semibold text-prose';
// `md:` repeated because the primitives set their own `md:text-sm`.
const CONTROL = 'text-[13px] md:text-[13px] text-foreground';

export function DocumentInspectorDetails({
  details,
  save,
}: {
  details: DocumentDetails;
  save: DocumentDetailsSave;
}) {
  const suggestions = usePovSuggestions();
  const { t } = useTranslation();
  const statusLabel = save.status
    ? t(STATUS_LABEL_KEYS[save.status])
    : t('status.none');
  const id = useId();
  const ids = {
    title: `${id}-title`,
    summary: `${id}-summary`,
    pov: `${id}-pov`,
    povList: `${id}-pov-options`,
  };

  return (
    <div className="flex flex-col gap-5">
      <div className={FIELD}>
        <Label htmlFor={ids.title} className={LABEL}>
          {t('inspector.title')}
        </Label>
        <Input
          id={ids.title}
          {...{ [INSPECTOR_AUTOFOCUS_ATTR]: '' }}
          value={save.title}
          onChange={(e) => save.setTitle(e.target.value)}
          onBlur={save.commitTitle}
          onKeyDown={(e) => {
            if (e.key === 'Enter') save.commitTitle();
          }}
          className={CONTROL}
        />
      </div>

      <div className={FIELD}>
        {/* A menu trigger can't be the target of <label for>, so the name
            comes from aria-label and this text is only visual. */}
        <span className={LABEL} aria-hidden>
          {t('status.label')}
        </span>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              aria-label={t('status.current', { status: statusLabel })}
              className={`h-9 w-full justify-start gap-2.5 px-3 font-normal hover:cursor-pointer ${CONTROL}`}
            >
              {save.status ? (
                <StatusDot status={save.status} />
              ) : (
                <EmptyStatusDot />
              )}
              <span className={save.status ? '' : 'text-muted-foreground'}>
                {statusLabel}
              </span>
              <Icon
                name="chevronDown"
                decorative
                className="ml-auto size-3.5 text-faint"
              />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="w-(--radix-dropdown-menu-trigger-width)"
          >
            <StatusMenuItems status={save.status} onChange={save.setStatus} />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className={FIELD}>
        <Label htmlFor={ids.summary} className={LABEL}>
          {t('inspector.summary')}
        </Label>
        <Textarea
          id={ids.summary}
          value={save.summary}
          placeholder={t('inspector.summaryPlaceholder')}
          onChange={(e) => save.setSummary(e.target.value)}
          className={`min-h-24 leading-5 ${CONTROL}`}
        />
      </div>

      {details.kind === 'document' && (
        <div className={FIELD}>
          <Label htmlFor={ids.pov} className={LABEL}>
            {t('inspector.pov')}
          </Label>
          <Input
            id={ids.pov}
            list={ids.povList}
            value={save.pov}
            maxLength={POV_MAX}
            placeholder={t('inspector.povPlaceholder')}
            autoComplete="off"
            onChange={(e) => save.setPov(e.target.value)}
            className={CONTROL}
          />
          <datalist id={ids.povList}>
            {suggestions.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>
      )}
    </div>
  );
}
