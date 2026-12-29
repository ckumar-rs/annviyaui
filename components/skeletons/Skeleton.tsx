import { ReactNode } from 'react';

type SkeletonProps = {
  className?: string;
};

export function Skeleton({ className = '' }: SkeletonProps) {
  return <div className={`shimmer rounded-md ${className}`} aria-hidden="true" />;
}

type SkeletonScreenProps = {
  children: ReactNode;
  label?: string;
  className?: string;
};

export function SkeletonScreen({
  children,
  label = 'Loading',
  className = '',
}: SkeletonScreenProps) {
  return (
    <div className={className} role="status" aria-busy="true" aria-live="polite">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
