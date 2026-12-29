/** Compact delivery / payment cues under PDP buy box. */
export function ProductTrustRow() {
  const items = [
    { label: 'Secure pay', hint: 'Stripe' },
    { label: 'Guest checkout', hint: 'No account needed' },
    { label: 'Order tracking', hint: 'In My Orders' },
  ];
  return (
    <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
      {items.map((item) => (
        <li
          key={item.label}
          className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 text-center sm:text-left"
        >
          <p className="text-xs font-semibold text-slate-800">{item.label}</p>
          <p className="text-[11px] text-slate-500">{item.hint}</p>
        </li>
      ))}
    </ul>
  );
}
