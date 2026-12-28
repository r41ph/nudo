import { useEffect, useState } from 'react';
import { useAtomValue } from 'jotai';
import { useTranslation } from 'react-i18next';
import { Icon } from '@ui/components/icon/icon';
import { useFormatters } from '@ui/hooks/use-formatters';
import {
  saveStatusAtom,
  lastSavedAtom,
} from '@web/shared/state/save-status.atom';

const STATUS_CONFIG = {
  unsaved: { textKey: 'saveBar.unsaved', color: 'text-accent-foreground' },
  saving: { textKey: 'saveBar.saving', color: 'text-muted-foreground' },
  saved: { textKey: 'saveBar.saved', color: 'text-status-done' },
  error: { textKey: 'saveBar.error', color: 'text-destructive' },
} as const;

// `showTimestamp={false}` keeps the state (including failures) without the
// "Last saved" line, for focus mode.
export function SaveBar({ showTimestamp = true }: { showTimestamp?: boolean }) {
  const { t } = useTranslation();
  const saveStatus = useAtomValue(saveStatusAtom);
  const lastSaved = useAtomValue(lastSavedAtom);
  const format = useFormatters();

  const [autoHidden, setAutoHidden] = useState(false);
  const [prevStatus, setPrevStatus] = useState(saveStatus);
  if (prevStatus !== saveStatus) {
    setPrevStatus(saveStatus);
    setAutoHidden(false);
  }

  useEffect(() => {
    if (saveStatus !== 'saved' && saveStatus !== 'error') return;
    const timer = setTimeout(() => setAutoHidden(true), 4000);
    return () => clearTimeout(timer);
  }, [saveStatus]);

  const isStatusVisible = saveStatus !== 'idle' && !autoHidden;

  const status =
    saveStatus in STATUS_CONFIG
      ? STATUS_CONFIG[saveStatus as keyof typeof STATUS_CONFIG]
      : null;

  return (
    <div className="flex items-center gap-3 text-sm">
      {/* Always rendered: a live region has to exist before its text changes
          for screen readers to announce the change. */}
      <div role="status">
        {isStatusVisible && status && (
          <div className={`flex items-center gap-1.5 ${status.color}`}>
            <Icon name="cloud" decorative className="h-3.5 w-3.5" />
            <span>{t(status.textKey)}</span>
          </div>
        )}
      </div>
      {showTimestamp && lastSaved && (
        <span className="text-sm text-muted-foreground">
          {t('saveBar.lastSaved', { time: format.time(lastSaved) })}
        </span>
      )}
    </div>
  );
}
