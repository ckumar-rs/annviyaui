import { useEffect, useRef, useState } from 'react';

/** Triggers a short CSS bump class when a numeric count increases (cart badges). */
export function useCountBump(count: number, durationMs = 420): boolean {
  const prev = useRef(count);
  const [bump, setBump] = useState(false);

  useEffect(() => {
    if (count > prev.current) {
      setBump(true);
      const t = window.setTimeout(() => setBump(false), durationMs);
      prev.current = count;
      return () => window.clearTimeout(t);
    }
    prev.current = count;
  }, [count, durationMs]);

  return bump;
}
