import Link from 'next/link';
import type { ReactNode } from 'react';

type SectionHeaderProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  href?: string;
  actionLabel?: string;
  /** Wolt-style pill vs text link */
  actionVariant?: 'link' | 'pill';
  className?: string;
  children?: ReactNode;
};

/** Shopify/Allbirds-style merchandising header: eyebrow, title, optional View all. */
export function SectionHeader({
  eyebrow,
  title,
  description,
  href,
  actionLabel = 'View all',
  actionVariant = 'link',
  className = '',
  children,
}: SectionHeaderProps) {
  return (
    <div className={`mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10 ${className}`}>
      <div className="min-w-0 max-w-2xl">
        {eyebrow ? (
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-teal-800/80">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl text-balance">
          {title}
        </h2>
        {description ? (
          <p className="mt-2 text-sm leading-relaxed text-slate-500 sm:text-base">{description}</p>
        ) : null}
        {children}
      </div>
      {href ? (
        actionVariant === 'pill' ? (
          <Link href={href} className="see-all-pill">
            {actionLabel}
            <span aria-hidden className="text-teal-700/70">
              →
            </span>
          </Link>
        ) : (
          <Link
            href={href}
            className="group inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-teal-800 transition-colors hover:text-teal-950"
          >
            {actionLabel}
            <span
              aria-hidden
              className="transition-transform duration-200 group-hover:translate-x-0.5"
            >
              →
            </span>
          </Link>
        )
      ) : null}
    </div>
  );
}
