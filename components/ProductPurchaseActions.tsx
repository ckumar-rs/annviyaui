import { useState } from 'react';
import { useRouter } from 'next/router';
import { Product } from '@/services/productService';
import { useCart } from '@/context/CartContext';
import { useCartFeedback } from '@/context/CartFeedbackContext';
import { useAuth } from '@/context/AuthContext';
import { notificationService } from '@/services/notificationService';
import { productHref } from '@/lib/productRoutes';
import { ADMIN_SHOPPING_BLOCKED_MESSAGE, isAdminUser } from '@/lib/adminShopping';
import {
  isWristbandProduct,
  toDefaultCartPayload,
} from '@/services/productCustomizationService';

type ProductPurchaseActionsProps = {
  product: Product;
  compact?: boolean;
};

export function ProductPurchaseActions({ product, compact = false }: ProductPurchaseActionsProps) {
  const router = useRouter();
  const { addItem, ensureGuestCartLoaded } = useCart();
  const { celebrateAdd } = useCartFeedback();
  const { isAuthenticated, user } = useAuth();
  const [addingToCart, setAddingToCart] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const isOutOfStock = product.stock === 0;
  const adminBlocked = isAuthenticated && isAdminUser(user);
  const needsCustomization = isWristbandProduct(product);
  const busy = addingToCart || buyingNow;

  const btnBase = compact
    ? 'flex-1 py-2 px-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-all touch-manipulation'
    : 'flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all touch-manipulation';

  const goToProductPage = () => {
    notificationService.success('Choose band color, number, and writing color on the product page');
    router.push(productHref(product));
  };

  const ensureCanPurchase = () => {
    if (adminBlocked) {
      notificationService.error(ADMIN_SHOPPING_BLOCKED_MESSAGE);
      return false;
    }
    if (isOutOfStock) {
      notificationService.error('This product is out of stock');
      return false;
    }
    return true;
  };

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!ensureCanPurchase() || busy) return;

    if (needsCustomization) {
      goToProductPage();
      return;
    }

    const sourceElement = e.currentTarget as HTMLElement;
    setAddingToCart(true);
    try {
      await addItem(toDefaultCartPayload(product, 1), { merge: 'add', openDrawer: false });
      setJustAdded(true);
      celebrateAdd({
        productName: product.name,
        imageUrl: product.images?.[0] || product.imageUrl,
        quantity: 1,
        sourceElement,
      });
      window.setTimeout(() => setJustAdded(false), 1200);
    } catch {
      // CartContext shows error
    } finally {
      setAddingToCart(false);
    }
  };

  const handleBuyNow = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!ensureCanPurchase() || busy) return;

    if (needsCustomization) {
      goToProductPage();
      return;
    }

    setBuyingNow(true);
    try {
      await addItem(toDefaultCartPayload(product, 1), { merge: 'set' });
      ensureGuestCartLoaded();
      router.push(isAuthenticated ? '/checkout' : '/guest-checkout');
    } catch {
      // CartContext shows error
    } finally {
      setBuyingNow(false);
    }
  };

  return (
    <div
      className={`flex gap-2 ${compact ? 'mt-2' : 'mt-3'}`}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={handleAddToCart}
        disabled={isOutOfStock || busy || adminBlocked}
        className={`${btnBase} active:scale-[0.97] ${
          justAdded
            ? 'add-success border border-teal-700 bg-teal-700 text-white'
            : isOutOfStock || adminBlocked
              ? 'cursor-not-allowed border border-slate-200 bg-slate-50 text-slate-400'
              : 'border border-teal-700/50 bg-white text-teal-800 hover:bg-teal-50 hover:border-teal-700'
        }`}
      >
        {addingToCart ? 'Adding…' : justAdded ? '✓ Added' : isOutOfStock ? 'Sold out' : 'Add to Cart'}
      </button>
      <button
        type="button"
        onClick={handleBuyNow}
        disabled={isOutOfStock || busy || adminBlocked}
        className={`${btnBase} active:scale-[0.97] ${
          isOutOfStock || adminBlocked
            ? 'cursor-not-allowed border border-slate-200 bg-slate-50 text-slate-400'
            : 'bg-teal-700 text-white hover:bg-teal-800'
        }`}
      >
        {buyingNow ? '…' : 'Buy Now'}
      </button>
    </div>
  );
}
