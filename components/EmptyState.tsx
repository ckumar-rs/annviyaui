import React from 'react';
import Link from 'next/link';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick?: () => void;
    href?: string;
  };
  secondaryAction?: {
    label: string;
    href: string;
  };
  variant?: 'default' | 'products' | 'orders' | 'cart' | 'search' | 'wishlist';
}

const ICONS: Record<NonNullable<EmptyStateProps['variant']>, React.ReactNode> = {
  products: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
    />
  ),
  orders: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
    />
  ),
  cart: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
    />
  ),
  search: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
    />
  ),
  wishlist: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
    />
  ),
  default: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  ),
};

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  secondaryAction,
  variant = 'default',
}) => {
  const ActionButton = action?.href ? (
    <Link
      href={action.href}
      className="touch-manipulation inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-900/15 transition-all hover:-translate-y-0.5 hover:bg-teal-800"
    >
      {action.label}
      <span aria-hidden>→</span>
    </Link>
  ) : action ? (
    <button
      type="button"
      onClick={action.onClick}
      className="touch-manipulation inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-900/15 transition-all hover:-translate-y-0.5 hover:bg-teal-800"
    >
      {action.label}
      <span aria-hidden>→</span>
    </button>
  ) : null;

  return (
    <div className="flex flex-col items-center justify-center px-4 py-14 sm:py-16">
      <div className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-white px-8 py-10 text-center shadow-[0_16px_40px_-28px_rgba(15,23,42,0.35)]">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-700/[0.08] text-teal-800 ring-1 ring-teal-700/10">
          {icon ?? (
            <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {ICONS[variant]}
            </svg>
          )}
        </div>
        <h3 className="font-display text-2xl font-bold tracking-tight text-slate-900">{title}</h3>
        {description ? (
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500">{description}</p>
        ) : null}
        {(ActionButton || secondaryAction) && (
          <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            {ActionButton}
            {secondaryAction ? (
              <Link
                href={secondaryAction.href}
                className="touch-manipulation text-sm font-semibold text-teal-800 hover:underline"
              >
                {secondaryAction.label}
              </Link>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
};
