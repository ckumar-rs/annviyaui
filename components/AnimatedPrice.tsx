import { useEffect, useRef, useState } from 'react';
import { useCurrency } from '@/context/CurrencyContext';

type Props = {
  value: number;
  className?: string;
  prefix?: string;
};

/** Soft tally when surcharge / sale unit price changes (Nike-style). */
export function AnimatedPrice({ value, className = '', prefix = '' }: Props) {
  const { format } = useCurrency();
  const [display, setDisplay] = useState(value);
  const [tick, setTick] = useState(false);
  const prev = useRef(value);

  useEffect(() => {
    if (prev.current === value) return;
    const from = prev.current;
    prev.current = value;
    setTick(true);

    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setDisplay(value);
      setTick(false);
      return;
    }

    const start = performance.now();
    const duration = 340;
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(from + (value - from) * eased);
      if (t < 1) raf = requestAnimationFrame(step);
      else {
        setDisplay(value);
        setTick(false);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <span className={`tabular-nums ${tick ? 'price-tick' : ''} ${className}`}>
      {prefix}
      {format(display)}
    </span>
  );
}
