import React from 'react';

type Props = {
  listening: boolean;
  processing?: boolean;
  supported: boolean;
  onClick: () => void;
  className?: string;
  size?: 'sm' | 'md';
};

function MicIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
        d="M12 1a3 3 0 00-3 3v7a3 3 0 006 0V4a3 3 0 00-3-3z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
        d="M19 10v1a7 7 0 01-14 0v-1M12 19v4M8 23h8"
      />
    </svg>
  );
}

export function VoiceSearchButton({
  listening,
  processing,
  supported,
  onClick,
  className = '',
  size = 'sm',
}: Props) {
  const dim = size === 'md' ? 'h-10 w-10' : 'h-8 w-8';
  const icon = size === 'md' ? 'h-5 w-5' : 'h-4 w-4';
  const disabled = !supported;

  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      disabled={disabled}
      className={`voice-mic relative inline-flex ${dim} shrink-0 items-center justify-center rounded-full touch-manipulation transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-500 ${
        listening
          ? 'bg-teal-700 text-white shadow-[0_0_0_4px_rgba(26,67,52,0.18)]'
          : processing
            ? 'bg-teal-50 text-teal-800'
            : 'text-slate-500 hover:bg-teal-50 hover:text-teal-800'
      } ${className}`}
      aria-label={
        disabled
          ? 'Voice search unavailable in this browser'
          : listening
            ? 'Stop voice search'
            : 'AI voice search'
      }
      aria-pressed={listening}
      title={
        disabled
          ? 'Voice search works in Chrome, Edge, or Safari'
          : listening
            ? 'Listening… tap to stop'
            : 'AI voice search'
      }
    >
      {listening && <span className="voice-pulse absolute inset-0 rounded-full" aria-hidden />}
      <MicIcon className={icon} />
    </button>
  );
}
