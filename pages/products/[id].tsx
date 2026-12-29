import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Layout } from '@/components/Layout';
import { ProductDetailSkeleton } from '@/components/skeletons/ProductDetailSkeleton';
import { RelatedProducts } from '@/components/RelatedProducts';
import { ProductUpsells } from '@/components/ProductUpsells';
import { BundleOffers } from '@/components/BundleOffers';
import { SEO } from '@/components/SEO';
import { StructuredData } from '@/components/StructuredData';
import { ProductCardGallery } from '@/components/ProductCardGallery';
import { EmptyState } from '@/components/EmptyState';
import { WristbandStorefrontFields } from '@/components/WristbandStorefrontFields';
import { StorefrontColorSelect } from '@/components/StorefrontColorSelect';
import { ProductAudienceBadge } from '@/components/ProductAudienceBadge';
import { PriceWithTaxNote } from '@/components/PriceWithTaxNote';
import { AnimatedPrice } from '@/components/AnimatedPrice';
import { Product3DViewer } from '@/components/Product3DViewer';
import { usePressHold } from '@/hooks/usePressHold';
import { getProductModels } from '@/lib/productMedia';
import { productService, Product } from '@/services/productService';
import { useCart } from '@/context/CartContext';
import { useCartFeedback } from '@/context/CartFeedbackContext';
import { useAuth } from '@/context/AuthContext';
import { notificationService } from '@/services/notificationService';
import { useProductCustomization } from '@/hooks/useProductCustomization';
import {
  isProductGuidSegment,
  productHref,
  productsListHref,
} from '@/lib/productRoutes';
import { getSiteUrl } from '@/lib/siteUrl';
import type { GetServerSideProps } from 'next';
import { ADMIN_SHOPPING_BLOCKED_MESSAGE, isAdminUser } from '@/lib/adminShopping';
import {
  colorNameToHex,
  getAvailableStock,
  getCartLineOptions,
  getEffectivePrices,
  hasVariants,
  isWristbandProduct,
} from '@/services/productCustomizationService';
import { ProductDetailsPanel } from '@/components/ProductDetailsPanel';
import { WishlistButton } from '@/components/WishlistButton';
import { ProductTrustRow } from '@/components/ProductTrustRow';
import { ProductReviews } from '@/components/ProductReviews';
import { PdpStickyBuyBar } from '@/components/PdpStickyBuyBar';
import { RecentlyViewed } from '@/components/RecentlyViewed';
import { StoreBreadcrumbs, productBreadcrumbs } from '@/components/StoreBreadcrumbs';
import { SizeGuideModal } from '@/components/SizeGuideModal';
import { BackInStockAlert } from '@/components/BackInStockAlert';
import { PdpExpressPay } from '@/components/PdpExpressPay';
import { PdpFreeShippingNudge } from '@/components/PdpFreeShippingNudge';
import { trackRecentlyViewed } from '@/lib/recentlyViewed';
import {
  buildProductDetails,
  productDescriptionForSeo,
} from '@/lib/productDescription';
import { useStoreBrand, brandPageTitle } from '@/context/StoreBrandContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useStorefrontSettings } from '@/hooks/useStorefrontSettings';

type ProductViewProps = {
  initialProduct?: Product | null;
};

export default function ProductView({ initialProduct = null }: ProductViewProps) {
  const { format, code, convertFromUsd, region } = useCurrency();
  const { storeName } = useStoreBrand();
  const router = useRouter();
  const segment = router.query.slug ?? router.query.id;
  const [product, setProduct] = useState<Product | null>(initialProduct);
  const { storefront } = useStorefrontSettings();
  const [loading, setLoading] = useState(!initialProduct);
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);
  const [updatingQuantity, setUpdatingQuantity] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const { addItem, items, updateQuantity, ensureGuestCartLoaded } = useCart();
  const { celebrateAdd } = useCartFeedback();
  const { isAuthenticated, user } = useAuth();
  const adminShoppingBlocked = isAuthenticated && isAdminUser(user);

  const {
    selectedColor,
    setSelectedColor,
    selectedSize,
    setSelectedSize,
    customNumber,
    setCustomNumber,
    writingColor,
    setWritingColor,
    isWristband,
    matchingCartItem,
    displayUnitPrice,
    colorSurchargeAmount,
    displayImage,
    validateSelection,
    toCartPayload,
  } = useProductCustomization(product, items);

  // Variant products sell per color/size combination; stock and prices follow the current selection.
  const selectionStock = product ? getAvailableStock(product, selectedColor, selectedSize) : 0;
  const selectionPrices = product
    ? getEffectivePrices(product, selectedColor, selectedSize)
    : { price: 0, salePrice: null as number | null };

  useEffect(() => {
    if (!segment) return;
    if (
      initialProduct &&
      (initialProduct.id === segment ||
        initialProduct.slug === segment ||
        (initialProduct.slug && productHref(initialProduct).endsWith(`/${segment}`)))
    ) {
      setProduct(initialProduct);
      setLoading(false);
      return;
    }
    const fetchProduct = async () => {
      try {
        const data = await productService.getByPublicId(segment as string);
        setProduct(data);
        if (
          data.slug &&
          typeof segment === 'string' &&
          isProductGuidSegment(segment) &&
          data.slug !== segment
        ) {
          router.replace(productHref(data), undefined, { shallow: false });
        }
      } catch {
        notificationService.error('Failed to load product');
        router.push(productsListHref);
      } finally {
        setLoading(false);
      }
    };
    void fetchProduct();
  }, [segment, router, initialProduct]);

  useEffect(() => {
    setQuantity(matchingCartItem?.quantity ?? 1);
  }, [matchingCartItem]);

  useEffect(() => {
    if (product) trackRecentlyViewed(product);
  }, [product]);

  const MAX_QUANTITY = 10;

  const handleQuantityChange = async (newQuantity: number) => {
    if (!product) return;

    const maxAllowed = Math.min(selectionStock, MAX_QUANTITY);
    const validQuantity = Math.max(1, Math.min(newQuantity, maxAllowed));

    if (newQuantity > MAX_QUANTITY) {
      notificationService.error(`Maximum quantity allowed per product is ${MAX_QUANTITY}`);
      setQuantity(MAX_QUANTITY);
      return;
    }

    setQuantity(validQuantity);

    if (matchingCartItem) {
      setUpdatingQuantity(true);
      try {
        await updateQuantity(product.id, validQuantity, getCartLineOptions(matchingCartItem));
      } catch {
        setQuantity(matchingCartItem.quantity);
      } finally {
        setUpdatingQuantity(false);
      }
    }
  };

  const handleIncrement = () => {
    const maxAllowed = Math.min(selectionStock, MAX_QUANTITY);
    if (product && quantity < maxAllowed) {
      handleQuantityChange(quantity + 1);
    } else if (quantity >= MAX_QUANTITY) {
      notificationService.error(`Maximum quantity allowed per product is ${MAX_QUANTITY}`);
    }
  };

  const handleDecrement = () => {
    if (quantity > 1) {
      handleQuantityChange(quantity - 1);
    }
  };

  const canDecQty = quantity > 1 && !updatingQuantity && selectionStock > 0;
  const canIncQty =
    !!product &&
    !updatingQuantity &&
    selectionStock > 0 &&
    quantity < Math.min(selectionStock, MAX_QUANTITY);
  const decHold = usePressHold({ onTick: handleDecrement, enabled: canDecQty });
  const incHold = usePressHold({ onTick: handleIncrement, enabled: canIncQty });

  const ensureValidSelection = () => {
    if (adminShoppingBlocked) {
      notificationService.error(ADMIN_SHOPPING_BLOCKED_MESSAGE);
      return false;
    }
    const message = validateSelection();
    if (message) {
      notificationService.error(message);
      return false;
    }
    if (product && selectionStock <= 0) {
      notificationService.error(
        hasVariants(product) ? 'This option is sold out — try another color or size' : 'This product is out of stock'
      );
      return false;
    }
    return true;
  };

  const handleAddToCart = async (e?: React.MouseEvent | React.SyntheticEvent) => {
    if (!product || !ensureValidSelection()) return;
    if (addingToCart || buyingNow) return;

    const sourceElement =
      e && 'currentTarget' in e ? (e.currentTarget as HTMLElement) : null;

    setAddingToCart(true);
    try {
      await addItem(toCartPayload(quantity), { merge: 'add', openDrawer: false });
      celebrateAdd({
        productName: product.name,
        imageUrl: displayImage || product.images?.[0] || product.imageUrl,
        quantity,
        sourceElement,
      });
    } catch {
      // Error already handled in CartContext
    } finally {
      setAddingToCart(false);
    }
  };

  const handleBuyNow = async () => {
    if (!product || !ensureValidSelection()) return;
    if (addingToCart || buyingNow) return;

    setBuyingNow(true);
    try {
      await addItem(toCartPayload(quantity), { merge: 'set' });
      ensureGuestCartLoaded();
      router.push(isAuthenticated ? '/checkout' : '/guest-checkout');
    } catch {
      // Error already notified in CartContext
    } finally {
      setBuyingNow(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <section className="min-h-screen bg-[#f4f7fa]">
          <ProductDetailSkeleton />
        </section>
      </Layout>
    );
  }

  if (!product) {
    return (
      <Layout>
          <div className="flex min-h-screen items-start justify-center bg-[#f4f7fa] px-4 pt-10">
            <EmptyState
              variant="products"
              title="Product not found"
              description="It may have been removed or the link is outdated."
              action={{ label: 'Browse products', href: productsListHref }}
              secondaryAction={{ label: 'Go home', href: '/' }}
            />
          </div>
      </Layout>
    );
  }

  const siteUrl = getSiteUrl();
  const productUrl = `${siteUrl}${productHref(product)}`;
  const previewInk = colorNameToHex(writingColor, product.colorHex);
  const hasColors = (product.colors?.length ?? 0) > 0;
  const hasSizes = (product.sizes?.length ?? 0) > 0;
  const productDetails = buildProductDetails(product.description, product);
  const seoDescription = product.seoDescription?.trim() || productDescriptionForSeo(product, region);
  const cartSubtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const projectedSubtotal = matchingCartItem
    ? cartSubtotal - matchingCartItem.price * matchingCartItem.quantity + displayUnitPrice * quantity
    : cartSubtotal + displayUnitPrice * quantity;
  return (
    <>
      <SEO
        title={brandPageTitle(product.seoTitle?.trim() || product.name, storeName)}
        description={seoDescription}
        keywords={`${product.name}, ${product.category}${storeName ? `, ${storeName}` : ''}`}
        image={displayImage}
        type="product"
        canonical={productUrl}
      />
      <StructuredData
        type="Product"
        data={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          description: seoDescription,
          sku: product.sku?.trim() || product.id,
          image: Array.from(
            new Set(
              [displayImage, product.imageUrl, ...(product.images ?? [])].filter(
                (src): src is string => Boolean(src)
              )
            )
          ),
          brand: {
            '@type': 'Brand',
            name: (product.brand || storeName || product.name).trim(),
          },
          category: product.category,
          ...(typeof product.averageRating === 'number' &&
          product.averageRating > 0 &&
          (product.reviewCount ?? 0) > 0
            ? {
                aggregateRating: {
                  '@type': 'AggregateRating',
                  ratingValue: product.averageRating.toFixed(1),
                  reviewCount: product.reviewCount,
                  bestRating: '5',
                },
              }
            : {}),
          offers: {
            '@type': 'Offer',
            url: productUrl,
            priceCurrency: code,
            price: convertFromUsd(Number(product.salePrice ?? product.price)).toFixed(code === 'INR' ? 0 : 2),
            availability:
              product.stock > 0
                ? 'https://schema.org/InStock'
                : 'https://schema.org/OutOfStock',
            seller: { '@type': 'Organization', name: storeName || 'Store' },
          },
        }}
      />
      <StructuredData
        type="BreadcrumbList"
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Shop rice',
              item: `${siteUrl}${productsListHref}`,
            },
            { '@type': 'ListItem', position: 3, name: product.name, item: productUrl },
          ],
        }}
      />
      <Layout>
        <section className="min-h-screen overflow-x-hidden bg-[#f4f7fa] pb-pdp-sticky md:pb-12">
          <div className="page-shell py-6 sm:py-8">
            <StoreBreadcrumbs items={productBreadcrumbs(product)} />

            <div className="grid grid-cols-1 gap-6 [&>*]:min-w-0 sm:gap-8 lg:grid-cols-2 lg:gap-12">
              <div
                data-pdp-gallery
                className="group relative min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-sm sm:p-3"
              >
                <Product3DViewer modelUrl={getProductModels(product)[0] || product.modelUrl}>
                  <ProductCardGallery
                    key={`${product.id}-${selectedColor ?? 'default'}`}
                    product={product}
                    variant="detail"
                    activeImageUrl={displayImage}
                    selectedColor={selectedColor}
                  />
                  {isWristband && customNumber.trim() && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <span
                        className="text-5xl font-black tracking-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)] sm:text-6xl"
                        style={{ color: previewInk }}
                      >
                        {customNumber.trim()}
                      </span>
                    </div>
                  )}
                </Product3DViewer>
              </div>

              <div className="min-w-0 space-y-6">
                <div>
                  <h1 className="mb-3 break-words font-display text-2xl font-bold text-slate-900 sm:text-3xl md:text-4xl">
                    {product.name}
                  </h1>
                  <div className="mb-4">
                    {selectionPrices.salePrice && !isWristband ? (
                      <div className="flex flex-wrap items-center gap-3">
                        <AnimatedPrice
                          value={displayUnitPrice}
                          className="text-2xl font-semibold text-teal-800"
                        />
                        <span className="text-lg text-slate-400 line-through">
                          {format(selectionPrices.price)}
                        </span>
                        <span className="rounded-md border border-teal-700/30 bg-teal-50 px-2 py-0.5 text-sm font-semibold text-teal-800">
                          {Math.round(((selectionPrices.price - selectionPrices.salePrice) / selectionPrices.price) * 100)}% OFF
                        </span>
                        {colorSurchargeAmount > 0 && (
                          <p className="w-full text-sm text-slate-500">
                            Includes {format(colorSurchargeAmount)} color fee
                          </p>
                        )}
                        <p className="w-full">
                          <PriceWithTaxNote unitPrice={displayUnitPrice} />
                        </p>
                      </div>
                    ) : (
                      <div>
                        <AnimatedPrice
                          value={displayUnitPrice}
                          className="text-2xl font-semibold text-teal-800"
                        />
                        {colorSurchargeAmount > 0 && (
                          <p className="mt-1 text-sm text-slate-500">
                            Includes {format(colorSurchargeAmount)} color
                            {isWristband ? ' band' : ''} fee
                          </p>
                        )}
                        <PriceWithTaxNote unitPrice={displayUnitPrice} />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-sm font-medium text-slate-800">
                      {product.category}
                    </span>
                    {product.subcategory ? (
                      <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm font-medium text-slate-700">
                        {product.subcategory}
                      </span>
                    ) : null}
                    <ProductAudienceBadge product={product} />
                    <span
                      className={`rounded-full border px-3 py-1 text-sm font-medium ${
                        selectionStock > 0
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-slate-50 text-slate-400'
                      }`}
                    >
                      {selectionStock > 0
                        ? `In Stock (${selectionStock})`
                        : hasVariants(product)
                          ? 'Sold out in this option'
                          : 'Out of Stock'}
                    </span>
                    <WishlistButton product={product} className="ml-auto sm:ml-0" />
                  </div>
                </div>

                {/* Amazon/Flipkart: key highlights next to buy box */}
                <ProductDetailsPanel
                  details={productDetails}
                  productName={product.name}
                  variant="highlights"
                />

                {hasColors && !isWristband && (
                  <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <StorefrontColorSelect
                      colors={product.colors}
                      colorHex={product.colorHex}
                      value={selectedColor}
                      onChange={setSelectedColor}
                      required
                      soldOut={product.stock === 0}
                      hint={
                        product.colorImages && Object.keys(product.colorImages).length > 0
                          ? 'Photo updates to match your color choice.'
                          : 'Choose from available colors.'
                      }
                    />
                    {(product.colorSurcharge ?? 0) > 0 && (
                      <p className="text-sm leading-relaxed text-slate-500">
                        {product.noSurchargeColors?.length
                          ? `${product.noSurchargeColors.join(' and ')} included at base price. `
                          : ''}
                        Other colors add {format(product.colorSurcharge!)}
                        {colorSurchargeAmount > 0
                          ? ` (${format(colorSurchargeAmount)} reflected in price above).`
                          : '.'}
                      </p>
                    )}
                  </div>
                )}

                {isWristband && (
                  <WristbandStorefrontFields
                    product={product}
                    selectedColor={selectedColor}
                    onSelectedColorChange={setSelectedColor}
                    customNumber={customNumber}
                    onCustomNumberChange={setCustomNumber}
                    writingColor={writingColor}
                    onWritingColorChange={setWritingColor}
                    colorSurchargeAmount={colorSurchargeAmount}
                  />
                )}

                {hasSizes && !isWristbandProduct(product) && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <h2 className="text-lg font-semibold text-slate-900">Size</h2>
                      <button
                        type="button"
                        onClick={() => setSizeGuideOpen(true)}
                        className="touch-manipulation text-sm font-semibold text-teal-700 hover:text-teal-800"
                      >
                        Size guide
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {product.sizes.map((size) => {
                        const locked = hasVariants(product)
                          ? getAvailableStock(product, selectedColor, size) <= 0
                          : product.stock === 0;
                        return (
                          <button
                            key={size}
                            type="button"
                            disabled={locked}
                            onClick={() => {
                              if (!locked) setSelectedSize(size);
                            }}
                            className={`variant-spring min-h-[44px] rounded-full border px-3 py-1.5 text-sm font-medium touch-manipulation ${
                              locked
                                ? 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400 line-through opacity-60'
                                : selectedSize === size
                                  ? 'border-teal-700 bg-teal-700 text-white'
                                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-600/40'
                            }`}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <label className="text-sm font-medium text-slate-900">
                      {matchingCartItem ? 'Quantity in cart' : 'Quantity'}
                    </label>
                    <div className="flex w-fit items-center rounded-lg border border-slate-200 bg-slate-50">
                      <button
                        type="button"
                        disabled={!canDecQty}
                        className="inline-flex min-h-[44px] min-w-[44px] select-none items-center justify-center px-4 py-2.5 text-slate-600 transition-transform touch-manipulation hover:bg-slate-100 active:scale-90 disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label="Decrease quantity"
                        {...decHold}
                      >
                        −
                      </button>
                      <span className="min-w-[3rem] border-x border-slate-200 px-5 py-2.5 text-center tabular-nums text-slate-900">
                        {updatingQuantity ? '…' : quantity}
                      </span>
                      <button
                        type="button"
                        disabled={!canIncQty}
                        className="inline-flex min-h-[44px] min-w-[44px] select-none items-center justify-center px-4 py-2.5 text-slate-600 transition-transform touch-manipulation hover:bg-slate-100 active:scale-90 disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label="Increase quantity"
                        {...incHold}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {matchingCartItem && (
                    <p className="text-center text-sm text-emerald-700">
                      ✓ Already in your cart ({matchingCartItem.quantity}{' '}
                      {matchingCartItem.quantity === 1 ? 'item' : 'items'})
                    </p>
                  )}

                  {selectionStock <= 0 ? (
                    <BackInStockAlert productId={product.id} />
                  ) : (
                    <>
                      <PdpFreeShippingNudge projectedSubtotal={projectedSubtotal} />
                      {selectionStock <= 5 && (
                        <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900">
                          Only {selectionStock} left — order soon
                        </p>
                      )}
                      {!adminShoppingBlocked && (
                        <PdpExpressPay
                          disabled={addingToCart || buyingNow}
                          line={{
                            productId: product.id,
                            name: product.name,
                            unitPrice: displayUnitPrice,
                            quantity,
                            selectedColor: selectedColor || undefined,
                            selectedSize: selectedSize || undefined,
                            customNumber: customNumber || undefined,
                            writingColor: writingColor || undefined,
                          }}
                        />
                      )}
                      <div className="flex flex-col gap-3 sm:flex-row">
                        <button
                          type="button"
                          onClick={handleAddToCart}
                          disabled={addingToCart || buyingNow || adminShoppingBlocked}
                          className={`min-h-[44px] flex-1 rounded-xl py-3.5 text-base font-semibold transition-all touch-manipulation sm:py-4 ${
                            !addingToCart && !buyingNow && !adminShoppingBlocked
                              ? 'border-2 border-teal-700 bg-white text-teal-800 hover:bg-teal-50'
                              : 'cursor-not-allowed border border-slate-200 bg-slate-50 text-slate-400'
                          }`}
                        >
                          {addingToCart ? 'Adding…' : 'Add to Cart'}
                        </button>
                        <button
                          type="button"
                          onClick={handleBuyNow}
                          disabled={addingToCart || buyingNow || adminShoppingBlocked}
                          className={`min-h-[44px] flex-1 rounded-xl py-3.5 text-base font-semibold transition-all touch-manipulation sm:py-4 ${
                            !addingToCart && !buyingNow && !adminShoppingBlocked
                              ? 'bg-teal-700 text-white hover:bg-teal-800'
                              : 'cursor-not-allowed border border-slate-200 bg-slate-50 text-slate-400'
                          }`}
                        >
                          {buyingNow ? 'Processing…' : 'Buy Now'}
                        </button>
                      </div>
                    </>
                  )}

                  {matchingCartItem && (
                    <Link
                      href="/cart"
                      className="block w-full rounded-xl border border-slate-200 py-3 text-center text-sm font-semibold text-slate-700 transition-colors hover:border-teal-700/40 hover:text-teal-800"
                    >
                      View cart →
                    </Link>
                  )}

                  <ProductTrustRow />
                  <ProductReviews productId={product.id} productName={product.name} />
                </div>

                <Link
                  href={productsListHref}
                  className="inline-flex items-center gap-2 text-sm text-slate-500 transition-colors hover:text-teal-700"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  Back to all products
                </Link>
              </div>
            </div>

            {/* Full-width Flipkart/Amazon details: Highlights | Description | Specs */}
            <div className="mt-8 min-w-0">
              <ProductDetailsPanel
                details={productDetails}
                productName={product.name}
                colors={product.colors}
                colorHex={product.colorHex}
                variant="full"
              />
            </div>

            <ProductUpsells productId={product.id} />
            <BundleOffers limit={2} />
            <RelatedProducts productId={product.id} category={product.category} />
            <div className="mt-4 pb-8">
              <RecentlyViewed excludeId={product.id} />
            </div>
          </div>
        </section>

        <PdpStickyBuyBar
          name={product.name}
          price={displayUnitPrice}
          stock={selectionStock}
          addingToCart={addingToCart}
          buyingNow={buyingNow}
          disabled={adminShoppingBlocked}
          expressPayAvailable={Boolean(storefront?.cardEnabled)}
          expressPayLabel={storefront?.onlineCheckoutLabel}
          onAddToCart={() => void handleAddToCart()}
          onBuyNow={() => void handleBuyNow()}
        />

        <SizeGuideModal
          open={sizeGuideOpen}
          onClose={() => setSizeGuideOpen(false)}
          availableSizes={product.sizes}
        />
      </Layout>
    </>
  );
}

export const getServerSideProps: GetServerSideProps<ProductViewProps> = async (context) => {
  const slugParam = context.params?.slug ?? context.params?.id;
  const segment = typeof slugParam === 'string' ? slugParam : undefined;
  if (!segment) {
    return { props: { initialProduct: null } };
  }

  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
  try {
    const res = await fetch(`${apiBase}/api/products/${encodeURIComponent(segment)}`);
    if (!res.ok) {
      return { props: { initialProduct: null } };
    }
    const product = (await res.json()) as Product;
    const canonicalSlug = product.slug;
    if (
      canonicalSlug &&
      isProductGuidSegment(segment) &&
      canonicalSlug !== segment
    ) {
      return {
        redirect: {
          destination: `/products/${canonicalSlug}`,
          permanent: true,
        },
      };
    }
    return { props: { initialProduct: product } };
  } catch {
    // Client fetch will handle errors.
  }

  return { props: { initialProduct: null } };
};
