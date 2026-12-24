import { useTranslation } from 'react-i18next';

export function PlotCounter({ label }: { label: string }) {
  const { t } = useTranslation();

  return (
    <p
      role="status"
      // Named apart from the drag live region, which is a status too.
      aria-label={t('plot.counter.label')}
      className="mt-auto shrink-0 px-2.5 py-2.5 text-xs text-muted-foreground"
    >
      {label}
    </p>
  );
}
