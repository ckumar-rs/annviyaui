type Props = {
  open: boolean;
  onClose: () => void;
  availableSizes?: string[];
};

const ROWS: { size: string; chest: string; waist: string; hips: string }[] = [
  { size: 'XS', chest: '32–34"', waist: '24–26"', hips: '34–36"' },
  { size: 'S', chest: '34–36"', waist: '26–28"', hips: '36–38"' },
  { size: 'M', chest: '38–40"', waist: '30–32"', hips: '40–42"' },
  { size: 'L', chest: '42–44"', waist: '34–36"', hips: '44–46"' },
  { size: 'XL', chest: '46–48"', waist: '38–40"', hips: '48–50"' },
  { size: 'XXL', chest: '50–52"', waist: '42–44"', hips: '52–54"' },
];

/** Apparel size chart modal — highlights sizes this product offers. */
export function SizeGuideModal({ open, onClose, availableSizes = [] }: Props) {
  if (!open) return null;
  const offered = new Set(availableSizes.map((s) => s.trim().toUpperCase()));

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center" role="dialog" aria-modal>
      <button type="button" className="absolute inset-0 bg-slate-900/50" aria-label="Close" onClick={onClose} />
      <div className="relative z-10 max-h-[85vh] w-full max-w-lg overflow-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">Size guide</h2>
            <p className="mt-1 text-sm text-slate-500">Body measurements — pick the closest match.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="touch-manipulation rounded-full p-2 text-slate-500 hover:bg-slate-100"
            aria-label="Close size guide"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[20rem] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <th className="py-2 pr-3 font-semibold">Size</th>
                <th className="py-2 pr-3 font-semibold">Chest</th>
                <th className="py-2 pr-3 font-semibold">Waist</th>
                <th className="py-2 font-semibold">Hips</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => {
                const active = offered.size === 0 || offered.has(row.size);
                return (
                  <tr
                    key={row.size}
                    className={`border-b border-slate-100 ${
                      active ? 'bg-teal-50/60 font-medium text-slate-900' : 'text-slate-400'
                    }`}
                  >
                    <td className="py-2.5 pr-3">{row.size}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{row.chest}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{row.waist}</td>
                    <td className="py-2.5 tabular-nums">{row.hips}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {offered.size > 0 && (
          <p className="mt-3 text-xs text-slate-500">
            Highlighted rows match sizes offered for this product.
          </p>
        )}
      </div>
    </div>
  );
}
