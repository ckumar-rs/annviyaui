import { useCallback, useRef, type KeyboardEvent, type PointerEvent } from 'react';

type Options = {
  /** Fires once on press, then accelerates while held. */
  onTick: () => void;
  enabled?: boolean;
  /** Delay before repeat starts */
  delayMs?: number;
  /** Interval once repeating */
  intervalMs?: number;
};

/** Apple Store–style press-and-hold for quantity steppers. */
export function usePressHold({
  onTick,
  enabled = true,
  delayMs = 380,
  intervalMs = 75,
}: Options) {
  const delayRef = useRef<number | undefined>(undefined);
  const intervalRef = useRef<number | undefined>(undefined);
  const onTickRef = useRef(onTick);
  onTickRef.current = onTick;

  const clear = useCallback(() => {
    if (delayRef.current) window.clearTimeout(delayRef.current);
    if (intervalRef.current) window.clearInterval(intervalRef.current);
    delayRef.current = undefined;
    intervalRef.current = undefined;
  }, []);

  const start = useCallback(
    (e: PointerEvent) => {
      if (!enabled) return;
      if (e.button != null && e.button !== 0) return;
      e.preventDefault();
      onTickRef.current();
      clear();
      delayRef.current = window.setTimeout(() => {
        intervalRef.current = window.setInterval(() => onTickRef.current(), intervalMs);
      }, delayMs);
    },
    [clear, delayMs, enabled, intervalMs]
  );

  const onKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!enabled) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onTickRef.current();
      }
    },
    [enabled]
  );

  return {
    onPointerDown: start,
    onPointerUp: clear,
    onPointerLeave: clear,
    onPointerCancel: clear,
    onKeyDown,
  };
}
