import { ReactNode } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { LogOut, Package } from '@/components/platform/icons';

/** Focused setup chrome — progress-first, not admin-console density. */
export function OnboardingShell({
  children,
  progressPct = 0,
  stepLabel,
}: {
  children: ReactNode;
  progressPct?: number;
  stepLabel?: string;
}) {
  const { user, logout } = useAuth();
  const pct = Math.max(0, Math.min(100, progressPct));

  return (
    <div className="min-h-screen flex flex-col text-foreground relative overflow-x-hidden">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-primary"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.55]"
        style={{
          background:
            'radial-gradient(ellipse 80% 50% at 50% -20%, color-mix(in srgb, var(--button) 22%, transparent), transparent), radial-gradient(ellipse 60% 40% at 100% 100%, color-mix(in srgb, var(--button) 8%, transparent), transparent)',
        }}
        aria-hidden
      />

      <header className="sticky top-0 z-30 border-b border-foreground/8 bg-contrast/85 backdrop-blur-md">
        <div className="flex h-12 items-center gap-3 px-4 sm:px-6 max-w-3xl mx-auto w-full">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-button text-button-text shrink-0">
            <Package className="h-4 w-4" strokeWidth={2} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-bold tracking-tight text-foreground leading-none">
              Tillwise
            </p>
            <p className="mt-0.5 truncate text-[11px] text-foreground/45">
              {stepLabel || 'Store setup'}
              {user?.email ? (
                <>
                  <span className="mx-1 text-foreground/20">·</span>
                  <span className="hidden sm:inline">{user.email}</span>
                </>
              ) : null}
            </p>
          </div>
          <Link
            href="/"
            className="hidden sm:inline touch-manipulation rounded-md px-2.5 py-1.5 text-xs font-medium text-foreground/50 hover:bg-foreground/5 hover:text-foreground"
          >
            Storefront
          </Link>
          <button
            type="button"
            onClick={() => logout()}
            className="touch-manipulation inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-foreground/55 hover:bg-foreground/5 hover:text-foreground"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
            Sign out
          </button>
        </div>
        {/* Explicit px heights — Astryx/theme min-sizes can inflate Tailwind h-1 into a second “header” bar */}
        <div
          className="w-full bg-foreground/[0.06] overflow-hidden"
          style={{ height: 3, minHeight: 3, maxHeight: 3 }}
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="bg-button transition-[width] duration-500 ease-out"
            style={{ width: `${pct}%`, height: 3, minHeight: 3 }}
          />
        </div>
      </header>

      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
