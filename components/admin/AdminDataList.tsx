import { ReactNode } from 'react';
import {
  adminGridScrollClassName,
  adminGridWrapperClassName,
  adminMobileCardClassName,
} from '@/lib/adminFormStyles';

type AdminDataListProps = {
  /** Mobile card list (shown below md). */
  mobile: ReactNode;
  /** Desktop table (or other dense layout) shown from md up. */
  desktop: ReactNode;
  /** Optional class on the outer wrapper. */
  className?: string;
  /** Wrap desktop in shared panel + horizontal scroll. Default true. */
  wrapDesktop?: boolean;
};

/**
 * Breakpoint split for dense admin/platform lists:
 * cards on &lt;md, table/rows on md+ (Astryx density + mobile-safe).
 */
export function AdminDataList({
  mobile,
  desktop,
  className = '',
  wrapDesktop = true,
}: AdminDataListProps) {
  return (
    <div className={`min-w-0 ${className}`}>
      <div className="md:hidden space-y-3 mb-4">{mobile}</div>
      {wrapDesktop ? (
        <div className={`hidden md:block ${adminGridWrapperClassName}`}>
          <div className={adminGridScrollClassName}>{desktop}</div>
        </div>
      ) : (
        <div className="hidden md:block min-w-0">{desktop}</div>
      )}
    </div>
  );
}

export function AdminMobileCard({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return <article className={`${adminMobileCardClassName} ${className}`}>{children}</article>;
}
