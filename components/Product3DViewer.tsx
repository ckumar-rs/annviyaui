import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
} from 'react';

type Props = {
  children: ReactNode;
  /** GLB/GLTF URL when available — loads model-viewer from CDN. */
  modelUrl?: string | null;
  className?: string;
  enabled?: boolean;
};

let modelViewerLoader: Promise<void> | null = null;

function loadModelViewer(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (customElements.get('model-viewer')) return Promise.resolve();
  if (modelViewerLoader) return modelViewerLoader;
  modelViewerLoader = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.type = 'module';
    script.src = 'https://unpkg.com/@google/model-viewer@3.5.0/dist/model-viewer.min.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('model-viewer failed to load'));
    document.head.appendChild(script);
  });
  return modelViewerLoader;
}

/**
 * PDP “3D” layer: pointer-tilt on the gallery, plus real GLB when modelUrl is set.
 */
export function Product3DViewer({
  children,
  modelUrl,
  className = '',
  enabled = true,
}: Props) {
  const shellRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [reduce, setReduce] = useState(false);
  const [mode, setMode] = useState<'photos' | 'model'>('photos');
  const [modelReady, setModelReady] = useState(false);
  const hasModel = Boolean(modelUrl?.trim());

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setReduce(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  useEffect(() => {
    if (!hasModel || mode !== 'model') return;
    let cancelled = false;
    loadModelViewer()
      .then(() => {
        if (!cancelled) setModelReady(true);
      })
      .catch(() => {
        if (!cancelled) setMode('photos');
      });
    return () => {
      cancelled = true;
    };
  }, [hasModel, mode, modelUrl]);

  const onMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!enabled || reduce || mode === 'model') return;
      const el = shellRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      setTilt({
        x: (0.5 - py) * 12,
        y: (px - 0.5) * 14,
      });
    },
    [enabled, mode, reduce]
  );

  const reset = useCallback(() => setTilt({ x: 0, y: 0 }), []);

  return (
    <div className={`relative ${className}`}>
      {hasModel && (
        <div className="mb-2 flex gap-1.5">
          <button
            type="button"
            onClick={() => setMode('photos')}
            className={`touch-manipulation rounded-full px-3 py-1 text-xs font-semibold transition ${
              mode === 'photos'
                ? 'bg-teal-700 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Photos
          </button>
          <button
            type="button"
            onClick={() => setMode('model')}
            className={`touch-manipulation rounded-full px-3 py-1 text-xs font-semibold transition ${
              mode === 'model'
                ? 'bg-teal-700 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            3D view
          </button>
        </div>
      )}

      {mode === 'model' && hasModel ? (
        <div className="aspect-square w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
          {modelReady ? (
            React.createElement('model-viewer', {
              src: modelUrl!,
              alt: '3D product model',
              'camera-controls': true,
              'touch-action': 'pan-y',
              'shadow-intensity': '0.6',
              exposure: '1',
              style: { width: '100%', height: '100%' },
            })
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-500">
              Loading 3D model…
            </div>
          )}
        </div>
      ) : (
        <div
          ref={shellRef}
          className="product-3d-stage"
          onPointerMove={onMove}
          onPointerLeave={reset}
          style={
            enabled && !reduce
              ? {
                  transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
                }
              : undefined
          }
        >
          <div className="product-3d-stage__shine" aria-hidden />
          {children}
        </div>
      )}
    </div>
  );
}
