import { useAtomValue } from 'jotai';
import { useTranslation } from 'react-i18next';
import { useFormatters } from '@ui/hooks/use-formatters';
import { useWordCount } from '@web/features/document/hooks/document.hooks';
import { useDailyWordDelta } from '@web/features/document/hooks/use-daily-word-delta';
import {
  currentDocumentAtom,
  liveWordCountAtom,
} from '@web/features/document/state/document.store';

function Count({ value, label }: { value: number; label: string }) {
  const format = useFormatters();

  return (
    <span className="whitespace-nowrap">
      <span className="font-semibold text-prose">{format.number(value)}</span>{' '}
      {label}
    </span>
  );
}

export function WordCountStrip() {
  const { t } = useTranslation();
  const currentDocument = useAtomValue(currentDocumentAtom);
  const liveWordCount = useAtomValue(liveWordCountAtom);
  const total = useWordCount();

  const docId = currentDocument?.id ?? null;
  const docCount =
    liveWordCount?.documentId === docId
      ? liveWordCount.count
      : (currentDocument?.wordCount ?? 0);
  const today = useDailyWordDelta(docId, docCount);

  return (
    <p
      // Rewritten on every live-count tick (500ms while typing); announcing
      // each one would make the editor unusable with a screen reader.
      aria-live="off"
      className="sticky bottom-0 flex justify-end gap-[18px] bg-background pr-[26px] pb-[18px] text-[11.5px] leading-5 text-muted-foreground tabular-nums"
    >
      <Count value={docCount} label={t('wordCount.document')} />
      <Count value={today} label={t('wordCount.today')} />
      <Count value={total} label={t('wordCount.total')} />
    </p>
  );
}
