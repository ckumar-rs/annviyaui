type ProductCardSkeletonProps = {
  compact?: boolean;
};

export function ProductCardSkeleton({ compact = false }: ProductCardSkeletonProps) {
  return (
    <div
      className={`overflow-hidden border border-slate-200/80 bg-white ${
        compact ? 'rounded-xl' : 'rounded-2xl'
      }`}
    >
      <div className={`shimmer ${compact ? 'aspect-square' : 'aspect-[4/5]'}`} />
      <div className={`space-y-3 ${compact ? 'p-3.5' : 'p-5'}`}>
        <div className="h-3 w-16 rounded-full shimmer" />
        <div className="h-4 w-3/4 rounded shimmer" />
        {!compact && <div className="h-3 w-full rounded shimmer" />}
        <div className="mt-2 h-6 w-20 rounded shimmer" />
        <div className="flex gap-2 pt-1">
          <div className="h-8 flex-1 rounded-lg shimmer" />
          <div className="h-8 flex-1 rounded-lg shimmer" />
        </div>
      </div>
    </div>
  );
}

export function ProductGridSkeleton({
  count = 8,
  compact = true,
  className = 'grid-auto-fill-catalog gap-4',
}: {
  count?: number;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={`grid items-stretch [&>*]:min-w-0 ${className}`}>
      {Array.from({ length: count }).map((_, index) => (
        <ProductCardSkeleton key={index} compact={compact} />
      ))}
    </div>
  );
}
