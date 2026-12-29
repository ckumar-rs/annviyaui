/** Shared form controls for admin + platform pages (AdminShell light brand tokens). */

export const adminSelectClassName =
  'w-full min-h-[44px] px-4 py-3 border border-foreground/20 rounded-xl focus:ring-2 focus:ring-button/50 focus:border-button/50 bg-contrast backdrop-blur-sm text-foreground transition-all appearance-none cursor-pointer touch-manipulation';

export const adminSelectOptionProps = {
  className: 'bg-contrast text-foreground',
} as const;

export const adminInputClassName =
  'w-full min-h-[44px] px-4 py-3 border border-foreground/20 rounded-xl focus:ring-2 focus:ring-button/50 focus:border-button/50 bg-contrast text-foreground placeholder-foreground/50 transition-all touch-manipulation';

export const adminTextareaClassName =
  'w-full min-h-[6rem] px-4 py-3 border border-foreground/20 rounded-xl focus:ring-2 focus:ring-button/50 focus:border-button/50 bg-contrast text-foreground placeholder-foreground/50 transition-all touch-manipulation resize-y';

export const adminLabelClassName = 'block text-sm font-medium text-foreground/80 mb-1.5';

/** Stack fields vertically on xs; 2-col grid from sm. */
export const adminFieldStackClassName = 'flex flex-col gap-4';

export const adminFieldGridClassName =
  'grid grid-cols-1 sm:grid-cols-2 gap-4 min-w-0';

export const adminFieldGrid3ClassName =
  'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 min-w-0';

export const adminPrimaryButtonClassName =
  'inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-button text-button-text font-semibold shadow-sm hover:bg-button-200 transition-colors touch-manipulation disabled:opacity-50 disabled:pointer-events-none';

export const adminSecondaryButtonClassName =
  'inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-foreground/15 bg-contrast text-foreground font-semibold hover:bg-foreground/[0.04] transition-colors touch-manipulation disabled:opacity-50 disabled:pointer-events-none';

export const adminDangerButtonClassName =
  'inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-red-400/30 bg-red-500/10 text-red-600 font-semibold hover:bg-red-500/15 transition-colors touch-manipulation disabled:opacity-50 disabled:pointer-events-none';

export const adminPageShellClassName =
  'w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 min-w-0 overflow-x-hidden';

export const adminStatGridClassName =
  'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 min-w-0';

export const adminMobileCardClassName =
  'rounded-2xl border border-foreground/10 bg-contrast p-4 shadow-sm min-w-0';

/** Shared table/grid theme — light panels on AdminShell `bg-primary`. */
export const adminGridWrapperClassName =
  'w-full bg-contrast rounded-2xl shadow-sm overflow-hidden border border-foreground/10';

export const adminGridScrollClassName = 'table-scroll-x';

export const adminGridTableClassName =
  'w-full min-w-[36rem] lg:min-w-0 table-fixed divide-y divide-foreground/10';

export const adminGridHeadClassName = 'bg-foreground/5';

export const adminGridHeadCellClassName =
  'px-3 py-3 sm:px-6 sm:py-4 text-left text-xs font-semibold text-foreground/60 uppercase tracking-wider';

export const adminGridHeadCellCompactClassName =
  'px-3 py-2.5 sm:px-4 sm:py-3 text-left text-xs font-semibold text-foreground/60 uppercase tracking-wide';

export const adminGridBodyClassName = 'bg-contrast divide-y divide-foreground/10';

export const adminGridRowClassName = 'hover:bg-foreground/[0.04] transition-colors';

export const adminGridRowSelectedClassName =
  'bg-button/10 hover:bg-button/15 transition-colors';

export const adminGridCellClassName = 'px-3 py-3 sm:px-6 sm:py-4 text-sm text-foreground';

export const adminGridCellCompactClassName = 'px-3 py-2 sm:px-4 sm:py-2 text-sm text-foreground';

export const adminGridCellMutedClassName = 'px-3 py-3 sm:px-6 sm:py-4 text-sm text-foreground/60';

/** Text-only muted helper (no table-cell padding). */
export const adminGridMutedTextClassName = 'text-sm text-foreground/60';

export const adminGridEmptyClassName =
  'text-center py-12 text-foreground/50 rounded-xl border-2 border-dashed border-foreground/20 bg-primary/40';
