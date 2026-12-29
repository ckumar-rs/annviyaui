import { ReactNode } from 'react';
import { Inbox, LucideIcon } from '@/components/platform/icons';

export function EmptyState({
  title,
  description,
  action,
  icon: Icon = Inbox,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <div className="rounded-lg border border-dashed border-foreground/12 bg-contrast/50 px-5 py-10 text-center">
      <Icon
        className="mx-auto h-8 w-8 text-foreground/25"
        strokeWidth={1.5}
        aria-hidden
      />
      <p className="mt-3 text-sm font-semibold text-foreground">{title}</p>
      {description ? (
        <p className="mt-1.5 text-sm text-foreground/55 max-w-md mx-auto leading-relaxed">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}
