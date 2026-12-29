import { ReactNode } from 'react';
import { ArrowLeft, Check, LucideIcon } from '@/components/platform/icons';

type StepMeta = {
  id: string;
  label: string;
  icon: LucideIcon;
};

export function OnboardingStepFrame({
  steps,
  activeIndex,
  locked,
  onSelect,
  title,
  description,
  children,
  footer,
}: {
  steps: StepMeta[];
  activeIndex: number;
  locked: (id: string) => boolean;
  onSelect: (id: string) => void;
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-lg px-4 sm:px-6 py-8 sm:py-10 pb-28">
      <ol className="flex items-center mb-8" aria-label="Setup progress">
        {steps.map((s, i) => {
          const done = i < activeIndex;
          const active = i === activeIndex;
          const isLocked = locked(s.id);
          const Icon = s.icon;
          return (
            <li key={s.id} className="contents">
              <button
                type="button"
                disabled={isLocked}
                title={s.label}
                aria-current={active ? 'step' : undefined}
                onClick={() => (!isLocked ? onSelect(s.id) : undefined)}
                className={`relative z-[1] flex h-9 w-9 shrink-0 items-center justify-center rounded-full border touch-manipulation transition-colors disabled:opacity-35 ${
                  active
                    ? 'border-button bg-button text-button-text shadow-sm'
                    : done
                      ? 'border-emerald-600/30 bg-emerald-500/15 text-emerald-800'
                      : 'border-foreground/12 bg-contrast text-foreground/40'
                }`}
              >
                {done && !active ? (
                  <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden />
                ) : (
                  <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                )}
                <span className="sr-only">
                  {i + 1}. {s.label}
                  {done ? ' (done)' : active ? ' (current)' : ''}
                </span>
              </button>
              {i < steps.length - 1 ? (
                <span
                  className={`h-px flex-1 mx-1 sm:mx-1.5 ${
                    i < activeIndex ? 'bg-button/45' : 'bg-foreground/10'
                  }`}
                  aria-hidden
                />
              ) : null}
            </li>
          );
        })}
      </ol>

      <p className="text-xs font-medium tabular-nums text-foreground/45 mb-2">
        Step {activeIndex + 1} of {steps.length}
        <span className="mx-1.5 text-foreground/20">·</span>
        {steps[activeIndex]?.label}
      </p>
      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
        {title}
      </h1>
      <p className="mt-2 text-sm sm:text-[15px] text-foreground/60 leading-relaxed max-w-md">
        {description}
      </p>

      <div className="mt-7">{children}</div>

      {footer ? (
        <div className="fixed bottom-0 inset-x-0 z-20 border-t border-foreground/8 bg-contrast/95 backdrop-blur-md">
          <div className="mx-auto max-w-lg px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
            {footer}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function OnboardingBack({
  onClick,
  disabled,
}: {
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="touch-manipulation inline-flex items-center gap-1.5 rounded-md px-3 py-2.5 text-sm font-medium text-foreground/60 hover:bg-foreground/5 hover:text-foreground disabled:opacity-40"
    >
      <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden />
      Back
    </button>
  );
}

export function OnboardingPrimary({
  children,
  onClick,
  type = 'button',
  disabled,
  form,
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  form?: string;
}) {
  return (
    <button
      type={type}
      form={form}
      disabled={disabled}
      onClick={onClick}
      className="touch-manipulation ml-auto inline-flex items-center justify-center gap-1.5 rounded-md bg-button text-button-text px-5 py-2.5 text-sm font-semibold hover:opacity-95 disabled:opacity-40 active:scale-[0.98] min-w-[8.5rem]"
    >
      {children}
    </button>
  );
}

export const fieldClass =
  'w-full px-3.5 py-3 border border-foreground/12 rounded-lg bg-contrast text-foreground text-[15px] placeholder:text-foreground/35 focus:outline-none focus:ring-2 focus:ring-button/35 focus:border-button/40';

export const labelClass = 'block text-sm font-medium text-foreground mb-1.5';
