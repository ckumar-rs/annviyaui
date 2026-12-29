import { notificationService } from '@/services/notificationService';
import { usePressHold } from '@/hooks/usePressHold';

const MAX_QUANTITY = 10;

type CartQuantityControlsProps = {
  quantity: number;
  onDecrement: () => void;
  onIncrement: () => void;
  disabled?: boolean;
  compact?: boolean;
};

export function CartQuantityControls({
  quantity,
  onDecrement,
  onIncrement,
  disabled = false,
  compact = false,
}: CartQuantityControlsProps) {
  const canDec = !disabled && quantity > 1;
  const canInc = !disabled && quantity < MAX_QUANTITY;

  const handleIncrement = () => {
    if (quantity >= MAX_QUANTITY) {
      notificationService.error(`Maximum quantity allowed per product is ${MAX_QUANTITY}`);
      return;
    }
    onIncrement();
  };

  const decHold = usePressHold({ onTick: onDecrement, enabled: canDec });
  const incHold = usePressHold({ onTick: handleIncrement, enabled: canInc });

  const btnClass = compact
    ? 'min-h-[36px] min-w-[36px] inline-flex items-center justify-center px-2 py-0.5 hover:bg-foreground/10 transition-transform touch-manipulation active:scale-90'
    : 'min-h-[44px] min-w-[44px] inline-flex items-center justify-center px-3 py-1 hover:bg-primary transition-transform touch-manipulation active:scale-90';

  return (
    <div
      className={`inline-flex items-center border border-foreground/20 rounded-lg shrink-0 bg-primary/40 ${
        compact ? 'text-xs' : 'text-sm'
      }`}
    >
      <button
        type="button"
        disabled={!canDec}
        className={`${btnClass} rounded-l-lg disabled:opacity-40 disabled:cursor-not-allowed text-foreground select-none`}
        aria-label="Decrease quantity"
        {...decHold}
      >
        −
      </button>
      <span
        className={`border-x border-foreground/20 text-center font-semibold text-foreground tabular-nums ${
          compact ? 'px-2 py-0.5 min-w-[1.75rem]' : 'px-4 py-1 min-w-[3rem]'
        }`}
      >
        {quantity}
      </span>
      <button
        type="button"
        disabled={!canInc}
        className={`${btnClass} rounded-r-lg disabled:opacity-40 disabled:cursor-not-allowed text-foreground select-none`}
        aria-label="Increase quantity"
        {...incHold}
      >
        +
      </button>
    </div>
  );
}
