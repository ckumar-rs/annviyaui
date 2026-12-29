import { Skeleton, SkeletonScreen } from '@/components/skeletons/Skeleton';
import { ProductGridSkeleton } from '@/components/skeletons/ProductCardSkeleton';

export function CatalogGridSkeleton({
  count = 8,
  compact = false,
  className = 'grid grid-auto-fill-lg gap-6 sm:gap-8 items-stretch [&>*]:min-w-0',
}: {
  count?: number;
  compact?: boolean;
  className?: string;
}) {
  return (
    <SkeletonScreen label="Loading products">
      <ProductGridSkeleton count={count} compact={compact} className={className} />
    </SkeletonScreen>
  );
}

export function CartPageSkeleton() {
  return (
    <SkeletonScreen label="Loading cart" className="min-h-screen bg-primary py-8">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Skeleton className="mb-6 h-8 w-40" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="flex min-w-0 gap-3 overflow-hidden rounded-2xl border border-slate-200 bg-white p-3">
                <Skeleton className="h-20 w-20 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/3" />
                  <Skeleton className="h-8 w-28" />
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </SkeletonScreen>
  );
}

export function CartDrawerSkeleton() {
  return (
    <SkeletonScreen label="Loading cart" className="space-y-3">
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="flex min-w-0 gap-3 overflow-hidden rounded-2xl border border-slate-200 bg-white p-3">
          <Skeleton className="h-20 w-20 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-8 w-24" />
          </div>
        </div>
      ))}
    </SkeletonScreen>
  );
}

export function CheckoutPageSkeleton() {
  return (
    <SkeletonScreen label="Loading checkout" className="min-h-screen bg-primary py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Skeleton className="mb-4 h-8 w-36" />
        <Skeleton className="mb-8 h-10 w-full max-w-md rounded-full" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-11 w-full rounded-xl" />
              <Skeleton className="h-11 w-full rounded-xl" />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Skeleton className="h-11 w-full rounded-xl" />
                <Skeleton className="h-11 w-full rounded-xl" />
              </div>
            </div>
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          </div>
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </SkeletonScreen>
  );
}

export function OrdersPageSkeleton() {
  return (
    <SkeletonScreen label="Loading orders" className="bg-primary">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <Skeleton className="mb-2 h-3 w-16" />
        <Skeleton className="mb-4 h-8 w-40" />
        <div className="mb-4 flex flex-wrap gap-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-9 w-24 rounded-full" />
          ))}
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex min-w-0 items-center gap-3 border-b border-slate-100 p-4 last:border-b-0">
              <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </div>
              <Skeleton className="h-4 w-16 shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </SkeletonScreen>
  );
}

export function OrderDetailSkeleton() {
  return (
    <SkeletonScreen label="Loading order" className="min-h-screen bg-primary py-8">
      <div className="mx-auto max-w-4xl space-y-4 px-4 sm:px-6">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-48" />
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex min-w-0 gap-3">
              <Skeleton className="h-16 w-16 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
        <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-5 w-1/3" />
        </div>
      </div>
    </SkeletonScreen>
  );
}

export function ProfilePageSkeleton() {
  return (
    <SkeletonScreen label="Loading profile" className="min-h-screen bg-primary py-8">
      <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6">
        <Skeleton className="h-8 w-36" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-20 w-full rounded-2xl" />
          ))}
        </div>
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-11 w-40 rounded-xl" />
        </div>
      </div>
    </SkeletonScreen>
  );
}

export function SuccessPageSkeleton() {
  return (
    <SkeletonScreen label="Loading confirmation" className="min-h-screen bg-primary py-12">
      <div className="mx-auto max-w-2xl space-y-4 px-4 text-center sm:px-6">
        <Skeleton className="mx-auto h-16 w-16 rounded-full" />
        <Skeleton className="mx-auto h-8 w-56" />
        <Skeleton className="mx-auto h-4 w-72 max-w-full" />
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 text-left">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </div>
    </SkeletonScreen>
  );
}

export function AddressListSkeleton() {
  return (
    <SkeletonScreen label="Loading addresses" className="space-y-3 py-4">
      {Array.from({ length: 2 }).map((_, index) => (
        <div key={index} className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-2/3" />
        </div>
      ))}
    </SkeletonScreen>
  );
}

export function AdminListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <SkeletonScreen label="Loading" className="min-w-0 px-4 py-6 sm:px-6">
      <Skeleton className="mb-2 h-8 w-48" />
      <Skeleton className="mb-5 h-4 w-72 max-w-full" />
      <div className="mb-4 flex flex-wrap gap-2">
        <Skeleton className="h-10 w-28 rounded-lg" />
        <Skeleton className="h-10 w-28 rounded-lg" />
        <Skeleton className="h-10 w-36 rounded-lg" />
      </div>
      <div className="mb-4 space-y-3 md:hidden">
        {Array.from({ length: Math.min(rows, 4) }).map((_, index) => (
          <div key={index} className="space-y-2 rounded-2xl border border-foreground/10 bg-contrast p-4">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        ))}
      </div>
      <div className="hidden overflow-hidden rounded-xl border border-foreground/10 md:block">
        <div className="grid grid-cols-4 gap-4 border-b border-foreground/10 p-3">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 w-14" />
          <Skeleton className="h-3 w-12" />
        </div>
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="grid grid-cols-4 gap-4 border-b border-foreground/5 p-3 last:border-b-0">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-12" />
          </div>
        ))}
      </div>
    </SkeletonScreen>
  );
}

export function AdminDashboardSkeleton() {
  return (
    <SkeletonScreen label="Loading dashboard" className="min-w-0 px-4 py-6 sm:px-6">
      <Skeleton className="mb-2 h-8 w-44" />
      <Skeleton className="mb-5 h-4 w-64 max-w-full" />
      <div className="mb-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="space-y-3 rounded-xl border border-foreground/10 bg-contrast p-4">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-7 w-24" />
          </div>
        ))}
      </div>
      <Skeleton className="mb-6 h-56 w-full rounded-xl" />
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex min-w-0 items-center gap-3 rounded-xl border border-foreground/10 bg-contrast p-3">
            <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </SkeletonScreen>
  );
}

export function AdminFormSkeleton() {
  return (
    <SkeletonScreen label="Loading form" className="min-w-0 px-4 py-6 sm:px-6">
      <Skeleton className="mb-2 h-8 w-52" />
      <Skeleton className="mb-6 h-4 w-72 max-w-full" />
      <div className="space-y-4 rounded-2xl border border-foreground/10 bg-contrast p-4">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-11 w-full rounded-xl" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-11 w-36 rounded-xl" />
      </div>
    </SkeletonScreen>
  );
}

export function PlatformPageSkeleton({
  variant = 'list',
}: {
  variant?: 'dashboard' | 'list' | 'form';
}) {
  if (variant === 'dashboard') return <AdminDashboardSkeleton />;
  if (variant === 'form') return <AdminFormSkeleton />;
  return <AdminListSkeleton />;
}

export function AuthWaitSkeleton({ label = 'Loading' }: { label?: string }) {
  return (
    <SkeletonScreen label={label} className="flex min-h-[40vh] items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
    </SkeletonScreen>
  );
}

export function ShellWaitSkeleton() {
  return (
    <SkeletonScreen label="Loading" className="min-h-screen bg-primary">
      <div className="border-b border-foreground/10 px-4 py-4">
        <Skeleton className="h-8 w-40" />
      </div>
      <div className="flex min-w-0">
        <div className="hidden w-56 shrink-0 space-y-3 border-r border-foreground/10 p-4 md:block">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-8 w-full rounded-lg" />
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <AdminDashboardSkeleton />
        </div>
      </div>
    </SkeletonScreen>
  );
}
