import React from 'react';

type Props = {
  processing?: boolean;
  onClick: () => void;
  className?: string;
  size?: 'sm' | 'md';
};

function CameraIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
        d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
        d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
      />
    </svg>
  );
}

export function ImageSearchButton({ processing, onClick, className = '', size = 'sm' }: Props) {
  const dim = size === 'md' ? 'h-10 w-10' : 'h-8 w-8';
  const icon = size === 'md' ? 'h-5 w-5' : 'h-4 w-4';

  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      disabled={processing}
      className={`relative inline-flex ${dim} shrink-0 items-center justify-center rounded-full touch-manipulation transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30 active:scale-95 disabled:opacity-60 ${
        processing
          ? 'bg-teal-50 text-teal-800'
          : 'text-slate-500 hover:bg-teal-50 hover:text-teal-800'
      } ${className}`}
      aria-label={processing ? 'Analyzing photo' : 'Search by image'}
      title={processing ? 'Analyzing photo…' : 'AI image search'}
    >
      {processing ? (
        <span
          className={`${icon} animate-spin rounded-full border-2 border-teal-700/30 border-t-teal-700`}
          aria-hidden
        />
      ) : (
        <CameraIcon className={icon} />
      )}
    </button>
  );
}
