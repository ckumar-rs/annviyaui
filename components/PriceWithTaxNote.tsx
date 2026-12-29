import { estimateTax, useSalesTaxRate } from '@/hooks/useSalesTaxRate';
import { useCurrency } from '@/context/CurrencyContext';

type PriceWithTaxNoteProps = {
  unitPrice: number;
  className?: string;
  compact?: boolean;
};

/** Shows unit price plus estimated sales tax (same rate as cart/checkout). */
export function PriceWithTaxNote({ unitPrice, className = '', compact = false }: PriceWithTaxNoteProps) {
  const { format } = useCurrency();
  const { rate, percent, loaded } = useSalesTaxRate();
  if (!loaded || rate <= 0) return null;

  const tax = estimateTax(unitPrice, rate);
  const total = Math.round((unitPrice + tax) * 100) / 100;

  return (
    <p className={`text-slate-500 ${compact ? 'text-[11px] mt-0.5' : 'text-sm mt-1'} ${className}`.trim()}>
      Est. {format(total)} with {percent}% tax ({format(tax)})
    </p>
  );
}
