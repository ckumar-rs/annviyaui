import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminBtn, AdminLinkBtn, AdminPage, AdminPageHeader, MoreMenu, MoreItem } from '@/components/admin/ui';
import { ArrowLeft, Download, Plus } from '@/components/platform/icons';
import { useAuth } from '@/context/AuthContext';
import { canManageStore } from '@/lib/storeAccess';
import {
  productService,
  Product,
  ProductCatalogSummary,
  ProductSort,
  ProductStockFilter,
  BulkProductChanges,
} from '@/services/productService';
import { notificationService } from '@/services/notificationService';
import { Pagination } from '@/components/Pagination';
import { AdminListSkeleton } from '@/components/skeletons/AppSkeletons';
import { EmptyState } from '@/components/EmptyState';
import {
  adminGridWrapperClassName,
  adminGridScrollClassName,
  adminGridTableClassName,
  adminGridHeadClassName,
  adminGridHeadCellCompactClassName,
  adminGridBodyClassName,
  adminGridRowClassName,
  adminGridRowSelectedClassName,
  adminGridCellCompactClassName,
  adminSelectClassName,
  adminSelectOptionProps,
  adminInputClassName,
} from '@/lib/adminFormStyles';
import { adminDashboardHref, getAdminReturnTab, getAdminBackLabel } from '@/lib/adminDashboard';
import {
  AdminActiveStatusFilter,
  AdminStatusCell,
  AdminStatusFilter,
} from '@/components/admin/AdminActiveStatus';
import { productHref } from '@/lib/productRoutes';
import { diffProductCsv, downloadCsv, parseCsv, productsToCsv, ProductCsvChange } from '@/lib/productCsv';
import { duplicateProduct, runLimited } from '@/lib/productAdminActions';
import { useCurrency } from '@/context/CurrencyContext';
import { catalogUsdToStoreInput, storeInputToCatalogUsd } from '@/lib/currency';

const SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'updated', label: 'Recently updated' },
  { value: 'name', label: 'Name A–Z' },
  { value: 'name_desc', label: 'Name Z–A' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'stock_asc', label: 'Stock: low to high' },
  { value: 'stock_desc', label: 'Stock: high to low' },
];

const STOCK_OPTIONS: { value: ProductStockFilter; label: string }[] = [
  { value: 'all', label: 'All stock levels' },
  { value: 'in', label: 'In stock' },
  { value: 'low', label: 'Low stock' },
  { value: 'out', label: 'Out of stock' },
];

type BulkDialog = 'price' | 'category' | 'stock' | null;

const LOW_STOCK_DEFAULT = 10;

function stockTone(stock: number, threshold: number) {
  if (stock <= 0) return 'text-red-300 bg-red-500/20 border border-red-500/30';
  if (stock <= threshold) return 'text-gold-300 bg-gold-500/20 border border-gold-500/30';
  return 'text-emerald-300 bg-emerald-500/20 border border-emerald-500/30';
}

function ModalShell({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
      <div
        className={`bg-contrast w-full ${wide ? 'sm:max-w-2xl' : 'sm:max-w-md'} max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-foreground/10 shadow-2xl`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="sticky top-0 bg-contrast flex items-center justify-between gap-3 px-5 py-4 border-b border-foreground/10">
          <h2 className="text-lg font-bold text-foreground min-w-0 break-words">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="touch-manipulation shrink-0 w-11 h-11 -mr-2 flex items-center justify-center text-foreground/60 hover:text-foreground"
            aria-label="Close"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export default function AdminProducts() {
  const { format, code, region } = useCurrency();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const dashboardReturnTab = getAdminReturnTab('metrics');
  const allowed = isAuthenticated && canManageStore(user);

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const initialLoadDone = useRef(false);
  const [summary, setSummary] = useState<ProductCatalogSummary | null>(null);
  const categoryOptions = summary?.categoryNames ?? [];

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<AdminActiveStatusFilter>('all');
  const [stockFilter, setStockFilter] = useState<ProductStockFilter>('all');
  const [sort, setSort] = useState<ProductSort>('newest');
  const [onSaleOnly, setOnSaleOnly] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, totalCount: 0, totalPages: 0 });

  const [togglingStatusId, setTogglingStatusId] = useState<string | null>(null);
  const [editingPrice, setEditingPrice] = useState<{ id: string; field: 'price' | 'salePrice' } | null>(null);
  const [priceValue, setPriceValue] = useState('');
  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [stockValue, setStockValue] = useState('');

  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set());
  const [bulkDialog, setBulkDialog] = useState<BulkDialog>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkPriceData, setBulkPriceData] = useState({
    price: '',
    salePrice: '',
    adjustmentType: 'percentage' as 'percentage' | 'fixed',
    adjustmentValue: '',
  });
  const [bulkCategory, setBulkCategory] = useState('');
  const [bulkStock, setBulkStock] = useState({ mode: 'set' as 'set' | 'adjust', value: '' });

  const [exporting, setExporting] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);
  const [importPreview, setImportPreview] = useState<{
    fileName: string;
    changes: ProductCsvChange[];
    unmatched: number;
    errors: string[];
  } | null>(null);
  const [importProgress, setImportProgress] = useState<number | null>(null);

  const lowStockThreshold = summary?.lowStockThreshold ?? LOW_STOCK_DEFAULT;

  useEffect(() => {
    if (authLoading) return;
    if (!allowed) {
      router.replace(isAuthenticated ? '/' : '/login?redirect=' + encodeURIComponent(router.asPath));
    }
  }, [authLoading, allowed, isAuthenticated, router]);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPagination((prev) => (prev.page === 1 ? prev : { ...prev, page: 1 }));
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const filterParams = useMemo(
    () => ({
      search: searchQuery || undefined,
      category: categoryFilter || undefined,
      status: statusFilter,
      stock: stockFilter,
      sort,
      onSale: onSaleOnly || undefined,
      includeHiddenCategories: true,
    }),
    [searchQuery, categoryFilter, statusFilter, stockFilter, sort, onSaleOnly]
  );

  const fetchProducts = useCallback(async () => {
    try {
      if (!initialLoadDone.current) setLoading(true);
      else setRefreshing(true);
      const result = await productService.getAll({
        ...filterParams,
        page: pagination.page,
        pageSize: pagination.pageSize,
      });
      if (Array.isArray(result)) {
        setProducts(result);
        setPagination((prev) => ({ ...prev, totalCount: result.length, totalPages: 1 }));
      } else {
        setProducts(result.products);
        setPagination((prev) => ({
          ...prev,
          totalCount: result.totalCount,
          totalPages: result.totalPages || Math.max(1, Math.ceil(result.totalCount / prev.pageSize)),
        }));
      }
    } catch {
      notificationService.error('Failed to load products');
    } finally {
      setLoading(false);
      setRefreshing(false);
      initialLoadDone.current = true;
    }
  }, [filterParams, pagination.page, pagination.pageSize]);

  const fetchSummary = useCallback(async () => {
    try {
      setSummary(await productService.getSummary());
    } catch {
      /* summary cards are optional */
    }
  }, []);

  useEffect(() => {
    if (!allowed) return;
    fetchProducts();
  }, [allowed, fetchProducts]);

  useEffect(() => {
    if (!allowed) return;
    fetchSummary();
  }, [allowed, fetchSummary]);

  useEffect(() => {
    setSelectedProducts(new Set());
  }, [filterParams]);

  const refreshAll = () => {
    fetchProducts();
    fetchSummary();
  };

  const resetPage = () => setPagination((prev) => ({ ...prev, page: 1 }));

  const applyQuickFilter = (next: { status?: AdminActiveStatusFilter; stock?: ProductStockFilter; onSale?: boolean }) => {
    setStatusFilter(next.status ?? 'all');
    setStockFilter(next.stock ?? 'all');
    setOnSaleOnly(!!next.onSale);
    resetPage();
  };

  const hasActiveFilters =
    !!searchQuery ||
    !!categoryFilter ||
    statusFilter !== 'all' ||
    stockFilter !== 'all' ||
    onSaleOnly ||
    sort !== 'newest';

  const clearFilters = () => {
    setSearchInput('');
    setSearchQuery('');
    setCategoryFilter('');
    setStatusFilter('all');
    setStockFilter('all');
    setOnSaleOnly(false);
    setSort('newest');
    resetPage();
  };

  const handleToggleStatus = async (product: Product) => {
    const nextActive = !(product.isActive ?? true);
    const action = nextActive ? 'activate' : 'deactivate';
    if (!confirm(`Are you sure you want to ${action} "${product.name}"?`)) return;
    try {
      setTogglingStatusId(product.id);
      await productService.update(product.id, { isActive: nextActive });
      notificationService.success(`Product ${nextActive ? 'activated' : 'deactivated'}`);
      refreshAll();
    } catch (error: any) {
      notificationService.error(error.response?.data?.message || `Failed to ${action} product`);
    } finally {
      setTogglingStatusId(null);
    }
  };

  const handlePriceEdit = (product: Product, field: 'price' | 'salePrice') => {
    setEditingStockId(null);
    setEditingPrice({ id: product.id, field });
    setPriceValue(
      field === 'price'
        ? catalogUsdToStoreInput(product.price, region)
        : product.salePrice
          ? catalogUsdToStoreInput(product.salePrice, region)
          : ''
    );
  };

  const handlePriceCancel = () => {
    setEditingPrice(null);
    setPriceValue('');
  };

  const handlePriceSave = async (product: Product) => {
    if (!editingPrice) return;
    const trimmed = priceValue.trim();
    try {
      if (editingPrice.field === 'price') {
        const value = storeInputToCatalogUsd(trimmed, region);
        if (value == null || value <= 0) {
          notificationService.error('Please enter a valid price');
          return;
        }
        await productService.updatePrice(product.id, value);
      } else if (trimmed === '') {
        await productService.updatePrice(product.id, undefined, undefined, true);
      } else {
        const value = storeInputToCatalogUsd(trimmed, region);
        if (value == null || value <= 0 || value >= product.price) {
          notificationService.error('Sale price must be above 0 and below the regular price');
          return;
        }
        await productService.updatePrice(product.id, undefined, value);
      }
      notificationService.success('Price updated');
      handlePriceCancel();
      refreshAll();
    } catch (error: any) {
      notificationService.error(error.response?.data?.message || 'Failed to update price');
    }
  };

  const handleStockEdit = (product: Product) => {
    setEditingPrice(null);
    setEditingStockId(product.id);
    setStockValue(String(product.stock));
  };

  const handleStockSave = async (product: Product) => {
    const value = Number(stockValue);
    if (!Number.isInteger(value) || value < 0) {
      notificationService.error('Stock must be a whole number of 0 or more');
      return;
    }
    try {
      await productService.update(product.id, { stock: value });
      notificationService.success('Stock updated');
      setEditingStockId(null);
      refreshAll();
    } catch (error: any) {
      notificationService.error(error.response?.data?.message || 'Failed to update stock');
    }
  };

  const handleDuplicate = async (product: Product) => {
    try {
      const copy = await duplicateProduct(product);
      notificationService.success('Draft copy created — review and activate it when ready');
      router.push(`/admin/products/${copy.id}/edit`);
    } catch (error: any) {
      notificationService.error(error.response?.data?.message || 'Failed to duplicate product');
    }
  };

  const toggleProductSelection = (productId: string) => {
    const next = new Set(selectedProducts);
    if (next.has(productId)) next.delete(productId);
    else next.add(productId);
    setSelectedProducts(next);
  };

  const allOnPageSelected = products.length > 0 && products.every((p) => selectedProducts.has(p.id));

  const toggleSelectAll = () => {
    setSelectedProducts(allOnPageSelected ? new Set() : new Set(products.map((p) => p.id)));
  };

  const runBulk = async (changes: BulkProductChanges, label: string) => {
    const ids = Array.from(selectedProducts);
    if (ids.length === 0) return;
    try {
      setBulkBusy(true);
      const res = await productService.bulkUpdate(ids, changes);
      notificationService.success(`${label}: ${res.count} product${res.count === 1 ? '' : 's'}`);
      setSelectedProducts(new Set());
      setBulkDialog(null);
      refreshAll();
    } catch (error: any) {
      notificationService.error(error.response?.data?.message || 'Bulk update failed');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkPriceUpdate = async () => {
    const productIds = Array.from(selectedProducts);
    if (productIds.length === 0) return;
    const options: {
      price?: number;
      salePrice?: number;
      adjustmentType?: 'percentage' | 'fixed';
      adjustmentValue?: number;
    } = {};
    if (bulkPriceData.price) options.price = storeInputToCatalogUsd(bulkPriceData.price, region);
    if (bulkPriceData.salePrice) options.salePrice = storeInputToCatalogUsd(bulkPriceData.salePrice, region);
    if (bulkPriceData.adjustmentValue) {
      options.adjustmentType = bulkPriceData.adjustmentType;
      options.adjustmentValue =
        bulkPriceData.adjustmentType === 'fixed'
          ? storeInputToCatalogUsd(bulkPriceData.adjustmentValue, region)
          : parseFloat(bulkPriceData.adjustmentValue);
    }
    if (Object.keys(options).length === 0) {
      notificationService.error('Enter a price, sale price, or adjustment');
      return;
    }
    try {
      setBulkBusy(true);
      await productService.bulkUpdatePrices(productIds, options);
      notificationService.success(`Updated prices for ${productIds.length} products`);
      setBulkDialog(null);
      setSelectedProducts(new Set());
      setBulkPriceData({ price: '', salePrice: '', adjustmentType: 'percentage', adjustmentValue: '' });
      refreshAll();
    } catch (error: any) {
      notificationService.error(error.response?.data?.message || 'Failed to update prices');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkStock = () => {
    const value = Number(bulkStock.value);
    if (!Number.isInteger(value) || (bulkStock.mode === 'set' && value < 0)) {
      notificationService.error('Enter a whole number');
      return;
    }
    if (bulkStock.mode === 'set') runBulk({ setStock: value }, 'Stock set');
    else runBulk({ adjustStock: value }, 'Stock adjusted');
  };

  const exportRows = async (onlySelected: boolean) => {
    try {
      setExporting(true);
      const result = await productService.getAll({ ...filterParams, page: 1, pageSize: 5000 });
      let list = Array.isArray(result) ? result : result.products;
      if (onlySelected) list = list.filter((p) => selectedProducts.has(p.id));
      const stamp = new Date().toISOString().slice(0, 10);
      downloadCsv(`products-${stamp}.csv`, productsToCsv(list, region));
      notificationService.success(`Exported ${list.length} products`);
    } catch {
      notificationService.error('Export failed');
    } finally {
      setExporting(false);
    }
  };

  const handleImportFile = async (file: File) => {
    try {
      const records = parseCsv(await file.text());
      if (records.length === 0) {
        notificationService.error('The CSV has no data rows');
        return;
      }
      if (!('id' in records[0]) && !('sku' in records[0])) {
        notificationService.error('The CSV needs an "id" or "sku" column to match products');
        return;
      }
      const result = await productService.getAll({ page: 1, pageSize: 5000, status: 'all', includeHiddenCategories: true });
      const all = Array.isArray(result) ? result : result.products;
      setImportPreview({ fileName: file.name, ...diffProductCsv(records, all, region) });
    } catch {
      notificationService.error('Could not read that CSV file');
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  const applyImport = async () => {
    if (!importPreview || importPreview.changes.length === 0) return;
    setImportProgress(0);
    const failures = await runLimited(
      importPreview.changes,
      4,
      async ({ product, changes }) => {
        await productService.update(product.id, changes);
      },
      setImportProgress
    );
    setImportProgress(null);
    const ok = importPreview.changes.length - failures.length;
    if (failures.length > 0) {
      notificationService.error(`${ok} updated, ${failures.length} failed (e.g. "${failures[0].item.product.name}")`);
    } else {
      notificationService.success(`Updated ${ok} products from CSV`);
    }
    setImportPreview(null);
    refreshAll();
  };

  if (authLoading || (loading && !initialLoadDone.current && allowed)) {
    return (
      <AdminShell>
        <div className="min-h-screen flex items-center justify-center bg-primary">
          <AdminListSkeleton />
        </div>
      </AdminShell>
    );
  }

  if (!allowed) return null;

  const statCards: {
    label: string;
    value: number | string;
    hint?: string;
    tone: string;
    active: boolean;
    onClick: () => void;
  }[] = [
    {
      label: 'All products',
      value: summary?.total ?? pagination.totalCount,
      hint: summary ? `${summary.categories} categories` : undefined,
      tone: 'border-foreground/10',
      active: statusFilter === 'all' && stockFilter === 'all' && !onSaleOnly,
      onClick: () => applyQuickFilter({}),
    },
    {
      label: 'Active',
      value: summary?.active ?? '—',
      hint: summary ? `${summary.inactive} hidden` : undefined,
      tone: 'border-emerald-500/30',
      active: statusFilter === 'active' && stockFilter === 'all' && !onSaleOnly,
      onClick: () => applyQuickFilter({ status: 'active' }),
    },
    {
      label: 'Low stock',
      value: summary?.lowStock ?? '—',
      hint: `1–${lowStockThreshold} units left`,
      tone: 'border-amber-400/35',
      active: stockFilter === 'low' && !onSaleOnly,
      onClick: () => applyQuickFilter({ stock: 'low' }),
    },
    {
      label: 'Out of stock',
      value: summary?.outOfStock ?? '—',
      hint: 'Customers cannot buy these',
      tone: 'border-red-400/35',
      active: stockFilter === 'out' && !onSaleOnly,
      onClick: () => applyQuickFilter({ stock: 'out' }),
    },
    {
      label: 'On sale',
      value: summary?.onSale ?? '—',
      hint: 'Sale price below regular',
      tone: 'border-foreground/10',
      active: onSaleOnly,
      onClick: () => applyQuickFilter({ onSale: true }),
    },
  ];

  const renderStock = (product: Product, compact: boolean) =>
    editingStockId === product.id ? (
      <div className="flex items-center gap-1.5">
        <input
          type="number"
          min="0"
          step="1"
          inputMode="numeric"
          value={stockValue}
          onChange={(e) => setStockValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleStockSave(product);
            if (e.key === 'Escape') setEditingStockId(null);
          }}
          className="w-20 px-2 py-1 border border-foreground/20 rounded-lg text-sm bg-contrast text-foreground focus:ring-2 focus:ring-button/50"
          autoFocus
          aria-label={`Stock for ${product.name}`}
        />
        <button type="button" onClick={() => handleStockSave(product)} className="touch-manipulation px-1.5 text-emerald-400 hover:text-emerald-300" aria-label="Save stock">✓</button>
        <button type="button" onClick={() => setEditingStockId(null)} className="touch-manipulation px-1.5 text-red-400 hover:text-red-300" aria-label="Cancel">✕</button>
      </div>
    ) : (
      <button
        type="button"
        onClick={() => handleStockEdit(product)}
        title="Click to edit stock"
        className={`touch-manipulation inline-flex min-w-[2.5rem] justify-center text-xs font-semibold px-2 py-0.5 rounded-full tabular-nums ${stockTone(product.stock, lowStockThreshold)}`}
      >
        {compact ? `Stock: ${product.stock}` : product.stock}
      </button>
    );

  const renderRowMenu = (product: Product) => (
    <MoreMenu iconOnly label={`Actions for ${product.name}`}>
      <MoreItem onClick={() => router.push(`/admin/products/${product.id}/edit`)}>Edit</MoreItem>
      <MoreItem onClick={() => window.open(productHref(product), '_blank', 'noopener')}>View on store</MoreItem>
      <MoreItem onClick={() => handleDuplicate(product)}>Duplicate as draft</MoreItem>
      <MoreItem onClick={() => handleStockEdit(product)}>Adjust stock</MoreItem>
      <MoreItem danger={product.isActive ?? true} onClick={() => handleToggleStatus(product)}>
        {product.isActive ?? true ? 'Deactivate' : 'Activate'}
      </MoreItem>
    </MoreMenu>
  );

  return (
    <AdminShell>
      <AdminPage wide>
        <AdminPageHeader
          breadcrumb={
            <Link
              href={adminDashboardHref(dashboardReturnTab)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground/50 hover:text-foreground touch-manipulation"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
              {getAdminBackLabel(dashboardReturnTab)}
            </Link>
          }
          title="Products"
          description="Catalog, pricing, inventory, and storefront visibility."
          actions={
            <>
              <AdminBtn onClick={() => exportRows(false)} disabled={exporting}>
                <Download className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
                {exporting ? 'Exporting…' : 'Export'}
              </AdminBtn>
              <AdminBtn onClick={() => importInputRef.current?.click()}>Import</AdminBtn>
              <input
                ref={importInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImportFile(f);
                }}
              />
              <AdminLinkBtn href="/admin/products/new" variant="primary">
                <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
                Add product
              </AdminLinkBtn>
            </>
          }
        />

        <div className="-mx-4 px-4 sm:mx-0 sm:px-0 flex gap-3 overflow-x-auto snap-x py-1 sm:py-0 sm:grid sm:grid-cols-2 lg:grid-cols-5 sm:overflow-visible mb-5">
          {statCards.map((card) => (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              aria-pressed={card.active}
              className={`touch-manipulation snap-start shrink-0 w-[9.5rem] sm:w-auto text-left rounded-lg border bg-contrast px-3.5 py-3 transition-colors hover:border-foreground/30 ${card.tone} ${
                card.active ? 'ring-2 ring-button/60' : ''
              }`}
            >
              <p className="text-[11px] font-medium uppercase tracking-wide text-foreground/45">{card.label}</p>
              <p className="mt-1.5 font-display text-xl sm:text-2xl font-semibold tabular-nums text-foreground">{card.value}</p>
              {card.hint ? <p className="mt-1 text-xs text-foreground/50">{card.hint}</p> : null}
            </button>
          ))}
        </div>

        <div className="bg-primary/80 backdrop-blur-xl rounded-2xl shadow-glass-lg p-4 mb-4 border border-foreground/10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-foreground mb-1.5" htmlFor="product-search">
                Search
              </label>
              <input
                id="product-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Name, description, brand or SKU"
                className={adminInputClassName}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-foreground mb-1.5">Category</label>
              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  resetPage();
                }}
                className={adminSelectClassName}
              >
                <option value="" {...adminSelectOptionProps}>All categories</option>
                {categoryOptions.map((c) => (
                  <option key={c} value={c} {...adminSelectOptionProps}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-foreground mb-1.5">Status</label>
              <AdminStatusFilter
                value={statusFilter}
                onChange={(value) => {
                  setStatusFilter(value);
                  resetPage();
                }}
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-foreground mb-1.5">Inventory</label>
              <select
                value={stockFilter}
                onChange={(e) => {
                  setStockFilter(e.target.value as ProductStockFilter);
                  resetPage();
                }}
                className={adminSelectClassName}
              >
                {STOCK_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value} {...adminSelectOptionProps}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-foreground mb-1.5">Sort</label>
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as ProductSort);
                  resetPage();
                }}
                className={adminSelectClassName}
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value} {...adminSelectOptionProps}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {hasActiveFilters ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-foreground/60">
              <span>
                {pagination.totalCount} matching product{pagination.totalCount === 1 ? '' : 's'}
              </span>
              <button type="button" onClick={clearFilters} className="touch-manipulation font-semibold text-button hover:underline py-1">
                Clear filters
              </button>
            </div>
          ) : null}
        </div>

        {selectedProducts.size > 0 && (
          <div className="sticky top-2 z-30 mb-4 rounded-xl border border-emerald-500/30 bg-contrast/95 backdrop-blur px-4 py-3 text-sm shadow-lg flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3">
            <span className="font-semibold text-foreground">
              {selectedProducts.size} selected
            </span>
            <div className="flex flex-wrap gap-2">
              <AdminBtn disabled={bulkBusy} onClick={() => runBulk({ isActive: true }, 'Activated')}>Activate</AdminBtn>
              <AdminBtn disabled={bulkBusy} onClick={() => runBulk({ isActive: false }, 'Deactivated')}>Deactivate</AdminBtn>
              <AdminBtn disabled={bulkBusy} onClick={() => setBulkDialog('price')}>Prices</AdminBtn>
              <AdminBtn disabled={bulkBusy} onClick={() => setBulkDialog('stock')}>Stock</AdminBtn>
              <AdminBtn disabled={bulkBusy} onClick={() => setBulkDialog('category')}>Category</AdminBtn>
              <MoreMenu label="Tags">
                <MoreItem onClick={() => runBulk({ isFeatured: true }, 'Marked featured')}>Mark featured</MoreItem>
                <MoreItem onClick={() => runBulk({ isFeatured: false }, 'Removed featured')}>Remove featured</MoreItem>
                <MoreItem onClick={() => runBulk({ isNewArrival: true }, 'Marked new arrival')}>Mark new arrival</MoreItem>
                <MoreItem onClick={() => runBulk({ isNewArrival: false }, 'Removed new arrival')}>Remove new arrival</MoreItem>
                <MoreItem onClick={() => runBulk({ isBestSeller: true }, 'Marked best seller')}>Mark best seller</MoreItem>
                <MoreItem onClick={() => runBulk({ isBestSeller: false }, 'Removed best seller')}>Remove best seller</MoreItem>
              </MoreMenu>
              <AdminBtn disabled={exporting} onClick={() => exportRows(true)}>Export selected</AdminBtn>
              <AdminBtn variant="ghost" onClick={() => setSelectedProducts(new Set())}>Clear</AdminBtn>
            </div>
          </div>
        )}

        <div className={refreshing ? 'opacity-60 pointer-events-none' : ''}>
          {products.length === 0 ? (
            <EmptyState
              variant="products"
              title={hasActiveFilters ? 'No products match these filters' : 'No products yet'}
              description={
                hasActiveFilters
                  ? 'Try a different search, or clear filters to see the full catalog.'
                  : 'Add your first product, or import a CSV.'
              }
              action={{ label: 'Add product', href: '/admin/products/new' }}
            />
          ) : (
            <>
              <div className="md:hidden mb-3 flex items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-sm text-foreground/70 touch-manipulation py-2">
                  <input
                    type="checkbox"
                    checked={allOnPageSelected}
                    onChange={toggleSelectAll}
                    className="rounded border-foreground/30 text-button focus:ring-button/50 w-5 h-5"
                  />
                  Select page
                </label>
              </div>
              <div className="md:hidden space-y-3 mb-4">
                {products.map((product) => (
                  <article key={product.id} className="rounded-2xl border border-foreground/10 bg-primary/80 p-4 shadow-glass-lg">
                    <div className="flex gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={selectedProducts.has(product.id)}
                        onChange={() => toggleProductSelection(product.id)}
                        className="mt-1 rounded border-foreground/30 text-button focus:ring-button/50 w-5 h-5 shrink-0"
                        aria-label={`Select ${product.name}`}
                      />
                      <Link
                        href={`/admin/products/${product.id}/edit`}
                        className="relative w-14 h-14 rounded-lg overflow-hidden border border-foreground/20 shrink-0"
                      >
                        <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/admin/products/${product.id}/edit`}
                          className="text-sm font-semibold text-foreground line-clamp-2 break-words"
                        >
                          {product.name}
                        </Link>
                        <p className="text-xs text-foreground/50 mt-0.5 break-words">
                          {product.category || 'Uncategorized'}
                          {product.subcategory ? ` / ${product.subcategory}` : ''}
                          {product.sku ? ` · ${product.sku}` : ''}
                        </p>
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 mt-2">
                          <p className="text-sm tabular-nums text-foreground/80">{format(product.price)}</p>
                          <p className="text-sm font-semibold tabular-nums text-gold-400 shrink-0">
                            {product.salePrice ? format(product.salePrice) : '—'}
                          </p>
                        </div>
                        <div className="mt-2">{renderStock(product, true)}</div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-foreground/10">
                      <AdminStatusCell
                        isActive={product.isActive ?? true}
                        onToggle={() => handleToggleStatus(product)}
                        disabled={togglingStatusId === product.id}
                      />
                      <AdminBtn onClick={() => router.push(`/admin/products/${product.id}/edit`)}>Edit</AdminBtn>
                      <div className="ml-auto">{renderRowMenu(product)}</div>
                    </div>
                  </article>
                ))}
              </div>

              <div className={`hidden md:block ${adminGridWrapperClassName}`}>
                <div className={adminGridScrollClassName}>
                  <table className={`${adminGridTableClassName} min-w-[980px] w-full`}>
                    <thead className={adminGridHeadClassName}>
                      <tr>
                        <th className={adminGridHeadCellCompactClassName}>
                          <input
                            type="checkbox"
                            checked={allOnPageSelected}
                            onChange={toggleSelectAll}
                            className="rounded border-foreground/30 text-button focus:ring-button/50 w-4 h-4"
                            aria-label="Select all products on this page"
                          />
                        </th>
                        <th className={adminGridHeadCellCompactClassName}>Product</th>
                        <th className={adminGridHeadCellCompactClassName}>Regular</th>
                        <th className={adminGridHeadCellCompactClassName}>Sale</th>
                        <th className={adminGridHeadCellCompactClassName}>Stock</th>
                        <th className={adminGridHeadCellCompactClassName}>Status</th>
                        <th className={adminGridHeadCellCompactClassName}>
                          <span className="sr-only">Actions</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className={adminGridBodyClassName}>
                      {products.map((product) => (
                        <tr
                          key={product.id}
                          className={`group ${selectedProducts.has(product.id) ? adminGridRowSelectedClassName : adminGridRowClassName}`}
                        >
                          <td className={`${adminGridCellCompactClassName} whitespace-nowrap`}>
                            <input
                              type="checkbox"
                              checked={selectedProducts.has(product.id)}
                              onChange={() => toggleProductSelection(product.id)}
                              className="rounded border-foreground/30 text-button focus:ring-button/50 w-4 h-4"
                              aria-label={`Select ${product.name}`}
                            />
                          </td>
                          <td className={adminGridCellCompactClassName}>
                            <div className="flex items-center gap-3 min-w-[240px]">
                              <Link
                                href={`/admin/products/${product.id}/edit`}
                                className="relative w-10 h-10 rounded-lg overflow-hidden border border-foreground/20 hover:border-button/60 transition-colors shrink-0"
                              >
                                <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                              </Link>
                              <div className="min-w-0">
                                <Link
                                  href={`/admin/products/${product.id}/edit`}
                                  className="text-sm font-semibold text-foreground hover:text-button transition-colors line-clamp-1"
                                >
                                  {product.name}
                                </Link>
                                <p className="text-xs text-foreground/50 mt-0.5 truncate max-w-[360px]">
                                  {product.category || 'Uncategorized'}
                                  {product.subcategory ? ` / ${product.subcategory}` : ''}
                                  {product.sku ? <span className="font-mono"> · {product.sku}</span> : null}
                                </p>
                                <div className="flex flex-wrap gap-1 mt-1.5">
                                  {product.isNewArrival && (
                                    <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/30">New</span>
                                  )}
                                  {product.isBestSeller && (
                                    <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold bg-gold-500/20 text-gold-300 border border-gold-500/30">Best</span>
                                  )}
                                  {product.isFeatured && (
                                    <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30">Featured</span>
                                  )}
                                  {product.salePrice != null && product.salePrice > 0 && (
                                    <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                      Sale {Math.round(((product.price - product.salePrice) / product.price) * 100)}%
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className={`${adminGridCellCompactClassName} whitespace-nowrap`}>
                            {editingPrice?.id === product.id && editingPrice.field === 'price' ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  value={priceValue}
                                  onChange={(e) => setPriceValue(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handlePriceSave(product);
                                    if (e.key === 'Escape') handlePriceCancel();
                                  }}
                                  className="w-20 px-2 py-1 border border-foreground/20 rounded-lg text-sm bg-contrast text-foreground focus:ring-2 focus:ring-button/50"
                                  autoFocus
                                />
                                <button type="button" onClick={() => handlePriceSave(product)} className="text-emerald-400 hover:text-emerald-300">✓</button>
                                <button type="button" onClick={handlePriceCancel} className="text-red-400 hover:text-red-300">✕</button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                className="text-sm text-foreground/80 hover:text-gold-400 font-medium tabular-nums"
                                onClick={() => handlePriceEdit(product, 'price')}
                                title="Click to edit"
                              >
                                {format(product.price)}
                              </button>
                            )}
                          </td>
                          <td className={`${adminGridCellCompactClassName} whitespace-nowrap`}>
                            {editingPrice?.id === product.id && editingPrice.field === 'salePrice' ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  value={priceValue}
                                  onChange={(e) => setPriceValue(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handlePriceSave(product);
                                    if (e.key === 'Escape') handlePriceCancel();
                                  }}
                                  placeholder="Empty = no sale"
                                  className="w-24 px-2 py-1 border border-foreground/20 rounded-lg text-sm bg-contrast text-foreground focus:ring-2 focus:ring-button/50"
                                  autoFocus
                                />
                                <button type="button" onClick={() => handlePriceSave(product)} className="text-emerald-400 hover:text-emerald-300">✓</button>
                                <button type="button" onClick={handlePriceCancel} className="text-red-400 hover:text-red-300">✕</button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                {product.salePrice ? (
                                  <span className="text-sm font-semibold text-gold-400 tabular-nums">{format(product.salePrice)}</span>
                                ) : (
                                  <span className="text-sm text-foreground/40">—</span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handlePriceEdit(product, 'salePrice')}
                                  className="text-xs text-button hover:text-button-200 transition-colors"
                                >
                                  {product.salePrice ? 'Edit' : 'Add'}
                                </button>
                              </div>
                            )}
                          </td>
                          <td className={`${adminGridCellCompactClassName} whitespace-nowrap`}>{renderStock(product, false)}</td>
                          <td className={`${adminGridCellCompactClassName} whitespace-nowrap`}>
                            <AdminStatusCell
                              isActive={product.isActive ?? true}
                              onToggle={() => handleToggleStatus(product)}
                              disabled={togglingStatusId === product.id}
                            />
                          </td>
                          <td className={`${adminGridCellCompactClassName} whitespace-nowrap`}>
                            <div className="flex items-center gap-2 justify-end">
                              <button
                                type="button"
                                onClick={() => router.push(`/admin/products/${product.id}/edit`)}
                                className="px-2.5 py-1 text-xs font-medium rounded-lg border border-foreground/20 text-foreground hover:border-button/50 hover:text-button transition-colors"
                              >
                                Edit
                              </button>
                              {renderRowMenu(product)}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        <Pagination
          page={pagination.page}
          pageSize={pagination.pageSize}
          totalCount={pagination.totalCount}
          totalPages={pagination.totalPages}
          onPageChange={(page) => setPagination((prev) => ({ ...prev, page }))}
          onPageSizeChange={(pageSize) => setPagination((prev) => ({ ...prev, page: 1, pageSize }))}
          itemLabel="products"
        />

        {bulkDialog === 'price' && (
          <ModalShell title={`Update prices (${selectedProducts.size})`} onClose={() => setBulkDialog(null)}>
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-foreground mb-2">Set regular price ({code})</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={bulkPriceData.price}
                  onChange={(e) => setBulkPriceData({ ...bulkPriceData, price: e.target.value })}
                  className={adminInputClassName}
                  placeholder="Leave empty to keep current"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-foreground mb-2">Set sale price ({code})</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={bulkPriceData.salePrice}
                  onChange={(e) => setBulkPriceData({ ...bulkPriceData, salePrice: e.target.value })}
                  className={adminInputClassName}
                  placeholder="Leave empty to keep current"
                />
              </div>
              <div className="border-t border-foreground/10 pt-5">
                <label className="block text-sm font-semibold text-foreground mb-2">Or adjust prices by</label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={bulkPriceData.adjustmentType}
                    onChange={(e) =>
                      setBulkPriceData({ ...bulkPriceData, adjustmentType: e.target.value as 'percentage' | 'fixed' })
                    }
                    className={adminSelectClassName}
                  >
                    <option value="percentage" {...adminSelectOptionProps}>Percentage (%)</option>
                    <option value="fixed" {...adminSelectOptionProps}>Fixed amount ({code})</option>
                  </select>
                  <input
                    type="number"
                    step="0.01"
                    value={bulkPriceData.adjustmentValue}
                    onChange={(e) => setBulkPriceData({ ...bulkPriceData, adjustmentValue: e.target.value })}
                    className={`${adminInputClassName} flex-1`}
                    placeholder={bulkPriceData.adjustmentType === 'percentage' ? 'e.g. 10 or -15' : 'e.g. 5 or -2'}
                  />
                </div>
              </div>
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
                <AdminBtn onClick={() => setBulkDialog(null)}>Cancel</AdminBtn>
                <AdminBtn variant="primary" disabled={bulkBusy} onClick={handleBulkPriceUpdate}>
                  Update prices
                </AdminBtn>
              </div>
            </div>
          </ModalShell>
        )}

        {bulkDialog === 'stock' && (
          <ModalShell title={`Update stock (${selectedProducts.size})`} onClose={() => setBulkDialog(null)}>
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(['set', 'adjust'] as const).map((mode) => (
                  <label
                    key={mode}
                    className={`touch-manipulation flex items-center gap-2 rounded-lg border px-3 py-3 text-sm cursor-pointer ${
                      bulkStock.mode === mode ? 'border-button/60 bg-button/10' : 'border-foreground/15'
                    }`}
                  >
                    <input
                      type="radio"
                      name="bulk-stock-mode"
                      checked={bulkStock.mode === mode}
                      onChange={() => setBulkStock({ ...bulkStock, mode })}
                    />
                    {mode === 'set' ? 'Set quantity to' : 'Add / remove units'}
                  </label>
                ))}
              </div>
              <input
                type="number"
                step="1"
                inputMode="numeric"
                min={bulkStock.mode === 'set' ? 0 : undefined}
                value={bulkStock.value}
                onChange={(e) => setBulkStock({ ...bulkStock, value: e.target.value })}
                className={adminInputClassName}
                placeholder={bulkStock.mode === 'set' ? 'e.g. 50' : 'e.g. 20 to add, -5 to remove'}
              />
              <p className="text-xs text-foreground/50">Stock never goes below 0.</p>
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
                <AdminBtn onClick={() => setBulkDialog(null)}>Cancel</AdminBtn>
                <AdminBtn variant="primary" disabled={bulkBusy || bulkStock.value === ''} onClick={handleBulkStock}>
                  Update stock
                </AdminBtn>
              </div>
            </div>
          </ModalShell>
        )}

        {bulkDialog === 'category' && (
          <ModalShell title={`Move to category (${selectedProducts.size})`} onClose={() => setBulkDialog(null)}>
            <div className="space-y-4">
              <input
                list="bulk-category-options"
                value={bulkCategory}
                onChange={(e) => setBulkCategory(e.target.value)}
                className={adminInputClassName}
                placeholder="Pick an existing category or type a new one"
                autoFocus
              />
              <datalist id="bulk-category-options">
                {categoryOptions.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
                <AdminBtn onClick={() => setBulkDialog(null)}>Cancel</AdminBtn>
                <AdminBtn
                  variant="primary"
                  disabled={bulkBusy || !bulkCategory.trim()}
                  onClick={() => runBulk({ category: bulkCategory.trim() }, `Moved to ${bulkCategory.trim()}`)}
                >
                  Move products
                </AdminBtn>
              </div>
            </div>
          </ModalShell>
        )}

        {importPreview && (
          <ModalShell title="Review CSV import" onClose={() => importProgress === null && setImportPreview(null)} wide>
            <div className="space-y-4">
              <p className="text-sm text-foreground/70 break-words">
                <span className="font-semibold text-foreground">{importPreview.fileName}</span> — rows are matched by{' '}
                <code>id</code>, then <code>sku</code>. Editable columns: name, category, brand, price, sale_price, stock, active.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
                <div className="rounded-lg border border-emerald-500/30 px-3 py-2">
                  <p className="text-xs text-foreground/50">Will update</p>
                  <p className="text-lg font-semibold tabular-nums">{importPreview.changes.length}</p>
                </div>
                <div className="rounded-lg border border-foreground/15 px-3 py-2">
                  <p className="text-xs text-foreground/50">No match</p>
                  <p className="text-lg font-semibold tabular-nums">{importPreview.unmatched}</p>
                </div>
                <div className="rounded-lg border border-red-400/35 px-3 py-2">
                  <p className="text-xs text-foreground/50">Rows with errors</p>
                  <p className="text-lg font-semibold tabular-nums">{importPreview.errors.length}</p>
                </div>
              </div>
              {importPreview.errors.length > 0 && (
                <ul className="max-h-28 overflow-y-auto rounded-lg border border-red-400/30 bg-red-500/5 p-3 text-xs text-red-700 space-y-1">
                  {importPreview.errors.slice(0, 50).map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              )}
              {importPreview.changes.length > 0 ? (
                <ul className="max-h-64 overflow-y-auto divide-y divide-foreground/10 rounded-lg border border-foreground/10">
                  {importPreview.changes.slice(0, 200).map(({ product, summary: s }) => (
                    <li key={product.id} className="px-3 py-2 text-sm min-w-0">
                      <p className="font-medium text-foreground break-words">{product.name}</p>
                      <p className="text-xs text-foreground/60 break-words">{s.join(' · ')}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-foreground/60">Nothing to change — every matched row already equals the catalog.</p>
              )}
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
                <AdminBtn disabled={importProgress !== null} onClick={() => setImportPreview(null)}>
                  Cancel
                </AdminBtn>
                <AdminBtn
                  variant="primary"
                  disabled={importProgress !== null || importPreview.changes.length === 0}
                  onClick={applyImport}
                >
                  {importProgress !== null
                    ? `Applying ${importProgress}/${importPreview.changes.length}…`
                    : `Apply ${importPreview.changes.length} change${importPreview.changes.length === 1 ? '' : 's'}`}
                </AdminBtn>
              </div>
            </div>
          </ModalShell>
        )}
      </AdminPage>
    </AdminShell>
  );
}
