import { ReactNode } from 'react';
import Link from 'next/link';
import { ChevronDown, LucideIcon, MoreHorizontal } from '@/components/platform/icons';

/** Shared platform admin primitives — denser Linear/Stripe-admin feel, StorePilot tokens. */

export function PlatformPage({
  children,
  wide,
}: {
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className={`w-full min-w-0 mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 overflow-x-hidden ${
        wide ? 'max-w-7xl' : 'max-w-6xl'
      }`}
    >
      {children}
    </div>
  );
}

export function PlatformPageHeader({
  title,
  description,
  actions,
  breadcrumb,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  breadcrumb?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {breadcrumb ? <div className="mb-1.5">{breadcrumb}</div> : null}
        <h1 className="font-display text-2xl sm:text-[1.75rem] font-bold tracking-tight text-foreground">
          {title}
        </h1>
        {description ? (
          <p className="mt-1 text-sm text-foreground/60 max-w-2xl leading-relaxed">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
      ) : null}
    </header>
  );
}

export function PlatformPanel({
  children,
  className = '',
  padded = true,
}: {
  children: ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <div
      className={`rounded-lg border border-foreground/10 bg-contrast ${
        padded ? 'p-4 sm:p-5' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function PlatformStat({
  label,
  value,
  hint,
  href,
  tone,
  icon: Icon,
}: {
  label: string;
  value: string;
  hint?: string;
  href?: string;
  tone?: 'default' | 'warn' | 'danger' | 'ok';
  icon?: LucideIcon;
}) {
  const toneBorder =
    tone === 'danger'
      ? 'border-red-400/35'
      : tone === 'warn'
        ? 'border-amber-400/35'
        : tone === 'ok'
          ? 'border-emerald-500/30'
          : 'border-foreground/10';

  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-wide text-foreground/45">{label}</p>
        {Icon ? (
          <Icon className="h-3.5 w-3.5 text-foreground/35 shrink-0" strokeWidth={1.75} aria-hidden />
        ) : null}
      </div>
      <p className="mt-1.5 font-display text-xl sm:text-2xl font-semibold tabular-nums tracking-tight text-foreground">
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-foreground/50 leading-snug">{hint}</p> : null}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={`block rounded-lg border bg-contrast px-3.5 py-3 hover:border-foreground/25 transition-colors touch-manipulation ${toneBorder}`}
      >
        {body}
      </Link>
    );
  }

  return (
    <div className={`rounded-lg border bg-contrast px-3.5 py-3 ${toneBorder}`}>{body}</div>
  );
}

export function StatusPill({
  status,
  className = '',
}: {
  status: string;
  className?: string;
}) {
  const tone =
    status === 'Active' || status === 'Paid' || status === 'ok'
      ? 'bg-emerald-500/15 text-emerald-800'
      : status === 'Suspended' || status === 'Failed' || status === 'error'
        ? 'bg-red-500/15 text-red-800'
        : status === 'Archived' || status === 'Cancelled'
          ? 'bg-foreground/8 text-foreground/50'
          : status === 'Pending' || status === 'warn' || status === 'Provisioning'
            ? 'bg-amber-500/15 text-amber-900'
            : 'bg-foreground/8 text-foreground/70';

  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold tabular-nums ${tone} ${className}`}
    >
      {status}
    </span>
  );
}

export function PlatformBtn({
  children,
  variant = 'secondary',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
}) {
  const styles =
    variant === 'primary'
      ? 'bg-button text-button-text hover:opacity-95'
      : variant === 'danger'
        ? 'border border-red-400/40 text-red-800 hover:bg-red-500/10'
        : variant === 'ghost'
          ? 'text-foreground/70 hover:bg-foreground/5 hover:text-foreground'
          : 'border border-foreground/15 text-foreground hover:bg-foreground/5';

  return (
    <button
      type="button"
      {...props}
      className={`touch-manipulation inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-semibold transition-colors disabled:opacity-40 active:scale-[0.98] ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

export function PlatformLinkBtn({
  href,
  children,
  variant = 'secondary',
  className = '',
}: {
  href: string;
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost';
  className?: string;
}) {
  const styles =
    variant === 'primary'
      ? 'bg-button text-button-text hover:opacity-95'
      : variant === 'ghost'
        ? 'text-foreground/70 hover:bg-foreground/5 hover:text-foreground'
        : 'border border-foreground/15 text-foreground hover:bg-foreground/5';

  return (
    <Link
      href={href}
      className={`touch-manipulation inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-semibold transition-colors active:scale-[0.98] ${styles} ${className}`}
    >
      {children}
    </Link>
  );
}

export function MoreMenu({
  label,
  children,
  iconOnly = false,
}: {
  label?: string;
  children: ReactNode;
  iconOnly?: boolean;
}) {
  return (
    <details className="relative group">
      <summary
        className="list-none touch-manipulation cursor-pointer inline-flex items-center gap-1 rounded-md border border-foreground/15 px-2.5 py-1.5 text-xs font-semibold text-foreground/80 hover:bg-foreground/5 [&::-webkit-details-marker]:hidden"
        aria-label={label || 'More actions'}
      >
        {iconOnly || !label ? (
          <MoreHorizontal className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
        ) : (
          <>
            {label}
            <ChevronDown className="h-3 w-3 opacity-60" strokeWidth={2} aria-hidden />
          </>
        )}
      </summary>
      <div className="absolute right-0 z-20 mt-1 min-w-[10rem] rounded-md border border-foreground/10 bg-contrast p-1 shadow-lg">
        {children}
      </div>
    </details>
  );
}

export function MoreItem({
  children,
  onClick,
  disabled,
  danger,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`block w-full rounded px-2.5 py-1.5 text-left text-xs font-medium touch-manipulation disabled:opacity-40 ${
        danger ? 'text-red-700 hover:bg-red-500/10' : 'text-foreground hover:bg-foreground/5'
      }`}
    >
      {children}
    </button>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-sm font-semibold text-foreground tracking-tight mb-3">{children}</h2>
  );
}
