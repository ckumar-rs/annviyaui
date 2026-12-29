import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { AdminShell } from '@/components/admin/AdminShell';
import { useRequireStoreAdmin } from '@/hooks/useRequireStoreAdmin';
import { productService } from '@/services/productService';
import { notificationService } from '@/services/notificationService';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { AdminFormSkeleton } from '@/components/skeletons/AppSkeletons';
import { ProductVariantConfig } from '@/components/admin/ProductVariantConfig';
import { ProductStorefrontFlags } from '@/components/admin/ProductStorefrontFlags';
import { ProductGalleryUpload } from '@/components/admin/ProductGalleryUpload';
import { useProductVariantConfig } from '@/hooks/useProductVariantConfig';
import { normalizeProductGalleryImages, primaryProductImage } from '@/lib/productMedia';
import { adminInputClassName } from '@/lib/adminFormStyles';
import { productHref } from '@/lib/productRoutes';
import { duplicateProduct } from '@/lib/productAdminActions';
import { ProductSearchPreview } from '@/components/admin/ProductSearchPreview';
import type { Product, ProductVariantOption } from '@/services/productService';
import {
  ProductCatalogDetailsFields,
  catalogDetailsFromProduct,
  catalogDetailsPayload,
  emptyCatalogDetails,
  validateCatalogDetails,
  type CatalogDetailsForm,
} from '@/components/admin/ProductCatalogDetailsFields';
import { ProductVariantMatrix, validateVariantRows } from '@/components/admin/ProductVariantMatrix';
import { ProductStockHistory } from '@/components/admin/ProductStockHistory';
import { useCurrency } from '@/context/CurrencyContext';
import { catalogUsdToStoreInput, storeInputToCatalogUsd } from '@/lib/currency';

type ProductEditTab = 'basic' | 'pricing' | 'media' | 'storefront' | 'variants' | 'catalog';

const PRODUCT_EDIT_TABS: { id: ProductEditTab; label: string }[] = [
  { id: 'basic', label: 'Basic Info' },
  { id: 'pricing', label: 'Pricing & Stock' },
  { id: 'media', label: 'Media' },
  { id: 'storefront', label: 'Storefront' },
  { id: 'variants', label: 'Variants' },
  { id: 'catalog', label: 'Catalog & SEO' },
];

export default function EditProduct() {
  const { region, code } = useCurrency();
  const router = useRouter();
  const { id } = router.query;
  const productsListHref = '/admin/products';
  const { authLoading, ready } = useRequireStoreAdmin();
  const [activeTab, setActiveTab] = useState<ProductEditTab>('basic');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const variant = useProductVariantConfig();
  const [loadedProduct, setLoadedProduct] = useState<Product | null>(null);
  const [categoryOptions, setCategoryOptions] = useState<string[]>([]);
  const [duplicating, setDuplicating] = useState(false);
  const [catalog, setCatalog] = useState<CatalogDetailsForm>(emptyCatalogDetails);
  const [variantRows, setVariantRows] = useState<ProductVariantOption[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    salePrice: '',
    category: '',
    subcategory: '',
    brand: '',
    sku: '',
    barcode: '',
    stock: '',
    isNewArrival: false,
    isBestSeller: false,
    isFeatured: false,
    isActive: true,
  });

  useEffect(() => {
    if (!ready) return;

    if (id && typeof id === 'string') {
      fetchProduct(id);
    }
    productService
      .getSummary()
      .then((s) => setCategoryOptions(s.categoryNames || []))
      .catch(() => undefined);
  }, [ready, id]);

  const fetchProduct = async (productId: string) => {
    try {
      const product = await productService.getById(productId, { includeHiddenCategories: true });
      setLoadedProduct(product);
      setCatalog(catalogDetailsFromProduct(product, region));
      setVariantRows(product.variants ?? []);
      setFormData({
        name: product.name,
        description: product.description,
        price: catalogUsdToStoreInput(product.price, region),
        salePrice: product.salePrice ? catalogUsdToStoreInput(product.salePrice, region) : '',
        category: product.category,
        subcategory: product.subcategory || '',
        brand: product.brand || '',
        sku: product.sku || '',
        barcode: product.barcode || '',
        stock: product.stock.toString(),
        isNewArrival: product.isNewArrival ?? false,
        isBestSeller: product.isBestSeller ?? false,
        isFeatured: product.isFeatured ?? false,
        isActive: product.isActive ?? true,
      });
      setGalleryImages(normalizeProductGalleryImages(product));
      variant.loadFromProduct({
        colors: product.colors || [],
        sizes: (product.sizes || []).map(String),
        colorImages: product.colorImages || {},
        colorHex: product.colorHex || {},
        customizationType: product.customizationType || '',
        colorSurcharge: product.colorSurcharge,
        noSurchargeColors: product.noSurchargeColors || [],
        customizationPolicy: product.customizationPolicy || '',
        imageObjectPosition: product.imageObjectPosition || '',
      });
    } catch {
      notificationService.error('Failed to load product');
      router.push(productsListHref);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!id || typeof id !== 'string') return;

    if (!formData.name.trim()) {
      notificationService.error('Product name is required');
      return;
    }
    if (!formData.description.trim()) {
      notificationService.error('Product description is required');
      return;
    }
    if (!formData.price || parseFloat(formData.price) <= 0) {
      notificationService.error('Valid price is required');
      return;
    }
    if (!formData.category.trim()) {
      notificationService.error('Product category is required');
      return;
    }
    if (variantRows.length === 0 && (!formData.stock || parseInt(formData.stock) < 0)) {
      notificationService.error('Valid stock quantity is required');
      return;
    }
    if (formData.salePrice && parseFloat(formData.salePrice) >= parseFloat(formData.price)) {
      notificationService.error('Sale price must be less than regular price');
      return;
    }

    if (galleryImages.length === 0) {
      notificationService.error('At least one product image is required');
      return;
    }

    const variantError = variant.validate();
    if (variantError) {
      notificationService.error(variantError);
      return;
    }
    const catalogError = validateCatalogDetails(catalog) || validateVariantRows(variantRows);
    if (catalogError) {
      notificationService.error(catalogError);
      setActiveTab('catalog');
      return;
    }

    setSaving(true);
    try {
      await productService.update(id, {
        name: formData.name.trim(),
        description: formData.description.trim(),
        price: storeInputToCatalogUsd(formData.price, region) ?? 0,
        salePrice: formData.salePrice ? storeInputToCatalogUsd(formData.salePrice, region) : undefined,
        clearSalePrice: !formData.salePrice,
        imageUrl: primaryProductImage(galleryImages),
        images: galleryImages,
        category: formData.category.trim(),
        subcategory: formData.subcategory.trim(),
        brand: formData.brand.trim(),
        sku: formData.sku.trim(),
        barcode: formData.barcode.trim(),
        stock: variantRows.length
          ? variantRows.filter((r) => r.isActive !== false).reduce((s, r) => s + (r.stock || 0), 0)
          : parseInt(formData.stock),
        isNewArrival: formData.isNewArrival,
        isBestSeller: formData.isBestSeller,
        isFeatured: formData.isFeatured,
        isActive: formData.isActive,
        ...variant.toApiPayload('update'),
        ...catalogDetailsPayload(catalog, { includeSlug: true, region }),
        variants: variantRows,
      });

      notificationService.success('Product updated successfully');
      router.push(productsListHref);
    } catch (error: any) {
      notificationService.error(error.response?.data?.message || 'Failed to update product');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading) {
    return (
      <AdminShell>
        <div className="min-h-screen flex items-center justify-center">
          <AdminFormSkeleton />
        </div>
      </AdminShell>
    );
  }

  if (!ready) {
    return null;
  }

  if (loading) {
    return (
      <AdminShell>
        <div className="min-h-screen flex items-center justify-center">
          <AdminFormSkeleton />
        </div>
      </AdminShell>
    );
  }

  const currentTabIndex = PRODUCT_EDIT_TABS.findIndex((tab) => tab.id === activeTab);
  const isFirstTab = currentTabIndex === 0;
  const isLastTab = currentTabIndex === PRODUCT_EDIT_TABS.length - 1;

  const goToPreviousTab = () => {
    if (!isFirstTab) setActiveTab(PRODUCT_EDIT_TABS[currentTabIndex - 1].id);
  };

  const goToNextTab = () => {
    if (!isLastTab) setActiveTab(PRODUCT_EDIT_TABS[currentTabIndex + 1].id);
  };

  const handleDuplicate = async () => {
    if (!loadedProduct) return;
    setDuplicating(true);
    try {
      const copy = await duplicateProduct(loadedProduct);
      notificationService.success('Draft copy created');
      router.push(`/admin/products/${copy.id}/edit`);
    } catch (error: any) {
      notificationService.error(error.response?.data?.message || 'Failed to duplicate product');
    } finally {
      setDuplicating(false);
    }
  };

  const priceNum = parseFloat(formData.price);
  const saleNum = parseFloat(formData.salePrice);
  const discountPct =
    priceNum > 0 && saleNum > 0 && saleNum < priceNum ? Math.round(((priceNum - saleNum) / priceNum) * 100) : null;

  return (
    <AdminShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 bg-primary min-h-screen">
        <div className="mb-8">
          <button
            onClick={() => router.push(productsListHref)}
            className="text-button hover:text-button-200 mb-4 flex items-center gap-2 font-medium transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Products
          </button>
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-3xl sm:text-4xl font-bold text-foreground">Edit Product</h1>
              {loadedProduct ? (
                <p className="mt-1 text-sm text-foreground/60 break-words">
                  {loadedProduct.name}
                  {!formData.isActive ? (
                    <span className="ml-2 inline-flex rounded-md bg-foreground/10 px-2 py-0.5 text-xs font-semibold">Hidden</span>
                  ) : null}
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              {loadedProduct ? (
                <a
                  href={productHref(loadedProduct)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="touch-manipulation inline-flex items-center justify-center rounded-xl border border-foreground/20 px-4 py-2.5 text-sm font-medium text-foreground hover:bg-primary/60"
                >
                  View on store
                </a>
              ) : null}
              <button
                type="button"
                onClick={handleDuplicate}
                disabled={duplicating || !loadedProduct}
                className="touch-manipulation inline-flex items-center justify-center rounded-xl border border-foreground/20 px-4 py-2.5 text-sm font-medium text-foreground hover:bg-primary/60 disabled:opacity-50"
              >
                {duplicating ? 'Duplicating…' : 'Duplicate'}
              </button>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="bg-primary/80 backdrop-blur-xl rounded-3xl shadow-glass-lg p-8 border-2 border-foreground/10">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-foreground">{PRODUCT_EDIT_TABS[currentTabIndex].label}</h2>
            <p className="text-sm text-foreground/60 mt-1">
              Step {currentTabIndex + 1} of {PRODUCT_EDIT_TABS.length}
            </p>
          </div>

          <div className="space-y-6 min-h-[320px]">
            {activeTab === 'basic' && (
              <>
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">
                    Product Name <span className="text-gold-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className={adminInputClassName}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">
                    Description <span className="text-gold-400">*</span>
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={4}
                    className={adminInputClassName}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">
                    Category <span className="text-gold-400">*</span>
                  </label>
                  <input
                    type="text"
                    list="product-category-options"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className={adminInputClassName}
                    placeholder="Pick an existing category or type a new one"
                    required
                  />
                  <datalist id="product-category-options">
                    {categoryOptions.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">Subcategory</label>
                  <input
                    type="text"
                    value={formData.subcategory}
                    onChange={(e) => setFormData({ ...formData, subcategory: e.target.value })}
                    className={adminInputClassName}
                    placeholder="Optional, e.g. Plates"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">SKU</label>
                  <input
                    type="text"
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    className={`${adminInputClassName} font-mono`}
                    placeholder="Optional — your internal product code"
                    maxLength={100}
                    autoCapitalize="characters"
                    spellCheck={false}
                  />
                  <p className="text-xs text-foreground/50 mt-1">Must be unique. Used to match rows in CSV import.</p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">Barcode</label>
                  <input
                    type="text"
                    value={formData.barcode}
                    onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                    className={`${adminInputClassName} font-mono`}
                    placeholder="UPC, EAN, or GTIN"
                    maxLength={64}
                    spellCheck={false}
                  />
                  <p className="text-xs text-foreground/50 mt-1">Scanned at receive and returns. Leave blank to use the SKU.</p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">Brand</label>
                  <input
                    type="text"
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    className={adminInputClassName}
                    placeholder="Optional — shown in storefront filters"
                  />
                </div>

                <div>
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      className="mr-2 w-4 h-4 rounded border-foreground/30 text-button focus:ring-button/50"
                    />
                    <span className="text-sm font-semibold text-foreground">Active on storefront</span>
                  </label>
                  <p className="text-xs text-foreground/50 mt-1 ml-6">
                    Uncheck to hide this product from customers without deleting it.
                  </p>
                </div>
              </>
            )}

            {activeTab === 'pricing' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">
                    Regular Price ({code}) <span className="text-gold-400">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className={adminInputClassName}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">
                    Sale Price ({code}) <span className="text-foreground/50 text-xs">(Optional)</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.salePrice}
                    onChange={(e) => setFormData({ ...formData, salePrice: e.target.value })}
                    className={adminInputClassName}
                  />
                  {discountPct != null ? (
                    <p className="text-xs text-emerald-600 mt-1">{discountPct}% off — shown as a sale on the store</p>
                  ) : formData.salePrice && saleNum >= priceNum ? (
                    <p className="text-xs text-red-600 mt-1">Must be lower than the regular price</p>
                  ) : null}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">
                    Stock Quantity <span className="text-gold-400">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={
                      variantRows.length
                        ? String(variantRows.filter((r) => r.isActive !== false).reduce((s, r) => s + (r.stock || 0), 0))
                        : formData.stock
                    }
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    className={adminInputClassName}
                    disabled={variantRows.length > 0}
                    required
                  />
                  {variantRows.length > 0 ? (
                    <p className="text-xs text-foreground/50 mt-1">Total of variant stock. Edit it per variant in Catalog &amp; SEO.</p>
                  ) : null}
                </div>
              </div>
            )}

            {activeTab === 'media' && (
              <ProductGalleryUpload
                images={galleryImages}
                onChange={setGalleryImages}
                uploading={uploading}
                onUploadingChange={setUploading}
              />
            )}

            {activeTab === 'storefront' && (
              <>
                <ProductStorefrontFlags
                  isNewArrival={formData.isNewArrival}
                  isBestSeller={formData.isBestSeller}
                  isFeatured={formData.isFeatured}
                  onChange={(field, value) => setFormData({ ...formData, [field]: value })}
                />
                <ProductSearchPreview
                  name={catalog.seoTitle.trim() || formData.name}
                  description={catalog.seoDescription.trim() || formData.description}
                  path={catalog.slug.trim() ? `/products/${catalog.slug.trim()}` : loadedProduct ? productHref(loadedProduct) : '/products'}
                  price={
                    discountPct != null
                      ? storeInputToCatalogUsd(formData.salePrice, region) ?? 0
                      : storeInputToCatalogUsd(formData.price, region) ?? 0
                  }
                  inStock={
                    variantRows.length
                      ? variantRows.filter((r) => r.isActive !== false).reduce((s, r) => s + (r.stock || 0), 0) > 0
                      : parseInt(formData.stock) > 0
                  }
                />
              </>
            )}

            {activeTab === 'variants' && (
              <ProductVariantConfig
                colors={variant.state.colors}
                onColorsChange={variant.setColors}
                colorHex={variant.state.colorHex}
                colorImages={variant.state.colorImages}
                onColorImageUpload={variant.handleColorImageUpload}
                uploadingColor={variant.uploadingColor}
                customizationType={variant.state.customizationType}
                onCustomizationTypeChange={variant.setCustomizationType}
                colorSurcharge={variant.state.colorSurcharge}
                onColorSurchargeChange={variant.setColorSurcharge}
                noSurchargeColors={variant.state.noSurchargeColors}
                onNoSurchargeColorToggle={variant.toggleNoSurchargeColor}
                customizationPolicy={variant.state.customizationPolicy}
                onCustomizationPolicyChange={variant.setCustomizationPolicy}
                imageObjectPosition={variant.state.imageObjectPosition}
                onImageObjectPositionChange={variant.setImageObjectPosition}
                sizes={variant.state.sizes}
                sizeInput={variant.sizeInput}
                onSizeInputChange={variant.setSizeInput}
                onAddSize={variant.addSize}
                onRemoveSize={variant.removeSize}
              />
            )}

            {activeTab === 'catalog' && (
              <div className="space-y-8">
                <ProductCatalogDetailsFields
                  value={catalog}
                  onChange={setCatalog}
                  sellingPrice={
                    (storeInputToCatalogUsd(formData.salePrice, region) ?? 0) > 0
                      ? storeInputToCatalogUsd(formData.salePrice, region) ?? 0
                      : storeInputToCatalogUsd(formData.price, region) ?? 0
                  }
                  showSlug
                />
                <ProductVariantMatrix
                  colors={variant.state.colors}
                  sizes={variant.state.sizes}
                  rows={variantRows}
                  onChange={setVariantRows}
                  basePrice={storeInputToCatalogUsd(formData.price, region) ?? 0}
                />
                {typeof id === 'string' ? <ProductStockHistory productId={id} /> : null}
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-4 pt-6 mt-8 border-t border-foreground/10">
            <button
              type="button"
              onClick={() => router.push(productsListHref)}
              className="px-6 py-3 border border-foreground/20 rounded-xl text-foreground hover:bg-primary/60 transition-all font-medium"
            >
              Cancel
            </button>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={goToPreviousTab}
                disabled={isFirstTab}
                className="px-5 py-3 border border-foreground/20 rounded-xl text-foreground hover:bg-primary/60 transition-all font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={goToNextTab}
                disabled={isLastTab}
                className="px-5 py-3 border border-foreground/20 rounded-xl text-foreground hover:bg-primary/60 transition-all font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="px-6 py-3 bg-button text-button-text rounded-xl hover:bg-button-200 font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center gap-2"
              >
                {saving ? (
                  <>
                    <LoadingSpinner />
                    Saving...
                  </>
                ) : (
                  'Update Product'
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </AdminShell>
  );
}
