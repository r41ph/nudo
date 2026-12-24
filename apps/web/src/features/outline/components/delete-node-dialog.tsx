import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@ui/components/ui/alert-dialog';

interface DeleteNodeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  descendantCount: number;
  onConfirm: () => void;
}

// Names the exact blast radius rather than "and its contents". Radix focuses
// Cancel on open, so the destructive button is never the default target.
export const DeleteNodeDialog = memo(function DeleteNodeDialog({
  open,
  onOpenChange,
  title,
  descendantCount,
  onConfirm,
}: DeleteNodeDialogProps) {
  const { t } = useTranslation();

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t('outline.deleteHeading', { title })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {descendantCount > 0
              ? t('outline.deleteDescriptionWithInside', {
                  count: descendantCount,
                })
              : t('outline.deleteDescription')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm}>
            {t('outline.delete')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
});
