type StepId = 'cart' | 'shipping' | 'payment' | 'done';

type CheckoutStepsProps = {
  current: StepId;
  className?: string;
};

const STEPS: { id: StepId; label: string }[] = [
  { id: 'cart', label: 'Cart' },
  { id: 'shipping', label: 'Shipping' },
  { id: 'payment', label: 'Payment' },
  { id: 'done', label: 'Done' },
];

const ORDER: StepId[] = ['cart', 'shipping', 'payment', 'done'];

/** Shopify-style checkout progress for guest + logged-in flows. */
export function CheckoutSteps({ current, className = '' }: CheckoutStepsProps) {
  const currentIdx = ORDER.indexOf(current);

  return (
    <nav aria-label="Checkout progress" className={`w-full ${className}`}>
      <ol className="flex items-center gap-1 sm:gap-2">
        {STEPS.map((step, i) => {
          const done = i < currentIdx;
          const active = i === currentIdx;
          return (
            <li key={step.id} className="flex min-w-0 flex-1 items-center gap-1 sm:gap-2">
              <div className="flex min-w-0 flex-col items-center gap-1.5 text-center sm:flex-row sm:gap-2 sm:text-left">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums transition-colors ${
                    done
                      ? 'bg-teal-700 text-white'
                      : active
                        ? 'bg-slate-900 text-white ring-2 ring-teal-600/30 ring-offset-2'
                        : 'bg-slate-100 text-slate-400'
                  }`}
                  aria-current={active ? 'step' : undefined}
                >
                  {done ? (
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    i + 1
                  )}
                </span>
                <span
                  className={`truncate text-[11px] font-semibold sm:text-sm ${
                    active ? 'text-slate-900' : done ? 'text-teal-800' : 'text-slate-400'
                  }`}
                >
                  {step.label}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div
                  className={`mx-0.5 hidden h-px flex-1 sm:block ${done ? 'bg-teal-600' : 'bg-slate-200'}`}
                  aria-hidden
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
