import { useTranslation } from 'react-i18next';
import { Button } from '@ui/components/ui/button';

interface PlotEmptyProps {
  editable: boolean;
  onStart: () => void;
  starting: boolean;
}

export function PlotEmpty({ editable, onStart, starting }: PlotEmptyProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-10 py-16 text-center">
      <h2 className="font-newsreader text-2xl font-semibold text-foreground">
        {t('plot.emptyHeading')}
      </h2>
      <p className="max-w-sm text-sm text-muted-foreground">
        {t('plot.emptyDescription')}
      </p>
      {editable ? (
        <Button onClick={onStart} disabled={starting}>
          {starting ? t('plot.starting') : t('plot.start')}
        </Button>
      ) : (
        <p className="rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
          {t('plot.viewOnly')}
        </p>
      )}
    </div>
  );
}
