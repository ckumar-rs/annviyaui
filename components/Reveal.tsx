import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

type Props = {
  children: ReactNode;
  className?: string;
  /** Stagger delay in ms when multiple Reveals mount together */
  delayMs?: number;
  /** Once visible, stay revealed (default true) */
  once?: boolean;
};

/** Soft entrance used by Amazon/Wolt-style home rails — fade + lift on scroll into view. */
export function Reveal({ children, className = '', delayMs = 0, once = true }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          if (once) io.disconnect();
        } else if (!once) {
          setVisible(false);
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [once]);

  const style: CSSProperties = {
    transitionDelay: visible ? `${delayMs}ms` : '0ms',
  };

  return (
    <div
      ref={ref}
      className={`reveal-block ${visible ? 'reveal-block--in' : ''} ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}
