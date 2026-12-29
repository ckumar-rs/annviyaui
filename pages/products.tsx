import { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import type { GetServerSideProps } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { getApiBaseUrl } from '@/services/apiBaseUrl';
import { Layout } from '@/components/Layout';
import { ProductCard } from '@/components/ProductCard';
import { ProductCardGallery } from '@/components/ProductCardGallery';
import { ProductPurchaseActions } from '@/components/ProductPurchaseActions';
import { ProductAudienceBadge } from '@/components/ProductAudienceBadge';
import { EmptyState } from '@/components/EmptyState';
import { ProductGridSkeleton } from '@/components/skeletons/ProductCardSkeleton';
import { Pagination } from '@/components/Pagination';
import { SEO } from '@/components/SEO';
import { TrustStrip } from '@/components/TrustStrip';
import { VoiceSearchButton } from '@/components/VoiceSearchButton';
import { ImageSearchButton } from '@/components/ImageSearchButton';
import { RecentlyViewed } from '@/components/RecentlyViewed';
import { useStoreBrand, brandPageTitle } from '@/context/StoreBrandContext';
import { useStorefrontSettings } from '@/hooks/useStorefrontSettings';
import { productService, Product } from '@/services/productService';
import { notificationService } from '@/services/notificationService';
import { productHref } from '@/lib/productRoutes';
import { useDebouncedValue } from '@/lib/useDebouncedValue';
import { useVoiceSearch } from '@/hooks/useVoiceSearch';
import { useImageSearch, IMAGE_SEARCH_PREVIEW_KEY } from '@/hooks/useImageSearch';
import { useCurrency } from '@/context/CurrencyContext';

type SortOption = 'name-asc' | 'name-desc' | 'price-asc' | 'price-desc' | 'newest';
type ViewMode = 'grid' | 'list';

const STORE_PAGE_SIZE_OPTIONS = [8, 16, 24] as const;

type ProductsPageProps = {
  initialProducts?: Product[];
  initialSearch?: string;
};

export default function Products({
  initialProducts = [],
  initialSearch = '',
}: ProductsPageProps) {
  const { format, convertFromUsd, convertToUsd, code } = useCurrency();
  const { storeName } = useStoreBrand();
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [loading, setLoading] = useState(initialProducts.length === 0);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('all');
  const [searchInput, setSearchInput] = useState<string>(initialSearch);
  const debouncedSearch = useDebouncedValue(searchInput, 350);
  const [sortOption, setSortOption] = useState<SortOption>('newest');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 10000]);
  const [showFilters, setShowFilters] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onSaleOnly, setOnSaleOnly] = useState(false);
  const [bestSellerOnly, setBestSellerOnly] = useState(false);
  const [selectedColor, setSelectedColor] = useState<string>('all');
  const [selectedSize, setSelectedSize] = useState<string>('all');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  /** Minimum average rating (0 = any). */
  const [minRating, setMinRating] = useState<number>(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(STORE_PAGE_SIZE_OPTIONS[0]);
  const { storefront } = useStorefrontSettings();
  const [pullY, setPullY] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const pullStartY = useRef<number | null>(null);
  /** Last query string we wrote — ignores echo so URL↔state does not loop. */
  const lastWrittenQuery = useRef<string | null>(null);
  const urlReady = useRef(false);

  const onVoiceFinal = useCallback((query: string) => {
    if (query) setSearchInput(query);
  }, []);
  const onVoiceInterim = useCallback((text: string) => {
    setSearchInput(text);
  }, []);
  const voice = useVoiceSearch({
    onFinalQuery: onVoiceFinal,
    onInterim: onVoiceInterim,
  });

  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const onImageResult = useCallback((result: { query: string; previewDataUrl: string }) => {
    setSearchInput(result.query);
    setImagePreview(result.previewDataUrl);
  }, []);
  const imageSearch = useImageSearch({ onResult: onImageResult });

  useEffect(() => {
    try {
      const preview = sessionStorage.getItem(IMAGE_SEARCH_PREVIEW_KEY);
      if (preview) {
        setImagePreview(preview);
        sessionStorage.removeItem(IMAGE_SEARCH_PREVIEW_KEY);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const readPlpQueryFromRouter = useCallback(() => {
    const q = router.query;
    return {
      search: typeof q.search === 'string' ? q.search : '',
      category: typeof q.category === 'string' ? q.category.trim() : '',
      subcategory: typeof q.subcategory === 'string' ? q.subcategory.trim() : '',
      sort: typeof q.sort === 'string' ? q.sort : '',
      inStock: typeof q.inStock === 'string' ? q.inStock : '',
      onSale: typeof q.onSale === 'string' ? q.onSale : '',
      best: typeof q.best === 'string' ? q.best : '',
      color: typeof q.color === 'string' ? q.color.trim() : '',
      size: typeof q.size === 'string' ? q.size.trim() : '',
      brand: typeof q.brand === 'string' ? q.brand.trim() : '',
      rating: typeof q.rating === 'string' ? q.rating : '',
      min: typeof q.min === 'string' ? q.min : '',
      max: typeof q.max === 'string' ? q.max : '',
    };
  }, [router.query]);

  const serializePlpQuery = (query: Record<string, string>) => {
    const keys = [
      'search',
      'category',
      'subcategory',
      'sort',
      'inStock',
      'onSale',
      'best',
      'color',
      'size',
      'brand',
      'rating',
      'min',
      'max',
    ] as const;
    const params = new URLSearchParams();
    for (const key of keys) {
      const v = query[key];
      if (v) params.set(key, v);
    }
    return params.toString();
  };

  const buildProductsQuery = (
    search: string,
    category: string,
    extras?: {
      sort?: SortOption;
      inStock?: boolean;
      onSale?: boolean;
      bestSeller?: boolean;
      color?: string;
      size?: string;
      brand?: string;
      minRating?: number;
      minPrice?: number;
      maxPrice?: number;
      catalogMax?: number;
      subcategory?: string;
    }
  ) => {
    const query: Record<string, string> = {};
    if (search.trim()) query.search = search.trim();
    if (category && category !== 'all') query.category = category;
    const subcategory = extras?.subcategory ?? selectedSubcategory;
    if (category && category !== 'all' && subcategory && subcategory !== 'all') {
      query.subcategory = subcategory;
    }
    const sort = extras?.sort ?? sortOption;
    if (sort && sort !== 'newest') query.sort = sort;
    if (extras?.inStock ?? inStockOnly) query.inStock = '1';
    if (extras?.onSale ?? onSaleOnly) query.onSale = '1';
    if (extras?.bestSeller ?? bestSellerOnly) query.best = '1';
    const color = extras?.color ?? selectedColor;
    const size = extras?.size ?? selectedSize;
    const brand = extras?.brand ?? selectedBrand;
    const rating = extras?.minRating ?? minRating;
    if (color && color !== 'all') query.color = color;
    if (size && size !== 'all') query.size = size;
    if (brand && brand !== 'all') query.brand = brand;
    if (rating > 0) query.rating = String(rating);
    const minP = extras?.minPrice ?? priceRange[0];
    const maxP = extras?.maxPrice ?? priceRange[1];
    const catalogMax =
      extras?.catalogMax ??
      Math.max(...products.map((p) => (p.salePrice ?? p.price) || 0), 1000);
    if (minP > 0) query.min = String(Math.round(convertFromUsd(minP)));
    // Only persist max after catalog is loaded and shopper narrowed the ceiling.
    if (products.length > 0 && Number.isFinite(maxP) && maxP > 0 && maxP < catalogMax) {
      query.max = String(Math.round(convertFromUsd(maxP)));
    }
    return query;
  };

  // Apply URL → state when the address bar changes externally (link / back / forward).
  useEffect(() => {
    if (!router.isReady) return;
    const fromRouter = readPlpQueryFromRouter();
    const key = serializePlpQuery(fromRouter);
    if (lastWrittenQuery.current === key) {
      urlReady.current = true;
      return;
    }

    setSearchInput(fromRouter.search);
    setSelectedCategory(fromRouter.category || 'all');
    setSelectedSubcategory(fromRouter.subcategory || 'all');
    if (
      fromRouter.sort === 'name-asc' ||
      fromRouter.sort === 'name-desc' ||
      fromRouter.sort === 'price-asc' ||
      fromRouter.sort === 'price-desc' ||
      fromRouter.sort === 'newest'
    ) {
      setSortOption(fromRouter.sort);
    } else {
      setSortOption('newest');
    }
    setInStockOnly(fromRouter.inStock === '1' || fromRouter.inStock === 'true');
    setOnSaleOnly(fromRouter.onSale === '1' || fromRouter.onSale === 'true');
    setBestSellerOnly(fromRouter.best === '1' || fromRouter.best === 'true');
    setSelectedColor(fromRouter.color || 'all');
    setSelectedSize(fromRouter.size || 'all');
    setSelectedBrand(fromRouter.brand || 'all');
    const ratingQ = fromRouter.rating ? Number(fromRouter.rating) : NaN;
    setMinRating(Number.isFinite(ratingQ) && ratingQ > 0 ? Math.min(5, Math.max(1, Math.floor(ratingQ))) : 0);
    const minQ = fromRouter.min ? Number(fromRouter.min) : NaN;
    const maxQ = fromRouter.max ? Number(fromRouter.max) : NaN;
    if (Number.isFinite(minQ) || Number.isFinite(maxQ)) {
      setPriceRange((prev) => [
        Number.isFinite(minQ) ? Math.max(0, convertToUsd(minQ)) : prev[0],
        Number.isFinite(maxQ) ? Math.max(0, convertToUsd(maxQ)) : prev[1],
      ]);
    }
    lastWrittenQuery.current = key;
    urlReady.current = true;
  }, [router.isReady, router.asPath, readPlpQueryFromRouter, convertToUsd]);

  // Push state → URL (shareable filters). Skips echoes we just wrote.
  useEffect(() => {
    if (!router.isReady || !urlReady.current) return;
    const nextQuery = buildProductsQuery(debouncedSearch, selectedCategory);
    const key = serializePlpQuery(nextQuery);
    if (key === lastWrittenQuery.current) return;
    if (key === serializePlpQuery(readPlpQueryFromRouter())) {
      lastWrittenQuery.current = key;
      return;
    }
    lastWrittenQuery.current = key;
    void router.replace({ pathname: '/products', query: nextQuery }, undefined, {
      shallow: true,
      scroll: false,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional state→URL only
  }, [
    debouncedSearch,
    selectedCategory,
    selectedSubcategory,
    sortOption,
    inStockOnly,
    onSaleOnly,
    bestSellerOnly,
    selectedColor,
    selectedSize,
    selectedBrand,
    minRating,
    priceRange,
    products.length,
    router.isReady,
  ]);

  const fetchProducts = useCallback(async (opts?: { soft?: boolean }) => {
    try {
      if (!opts?.soft) setLoading(true);
      const search = debouncedSearch.trim();
      const filters = search ? { search } : undefined;
      const result = await productService.getAll(filters);
      const data = Array.isArray(result) ? result : result.products;
      setProducts(data);
      if (!opts?.soft) {
        const nextMax = Math.max(
          ...data.map((p: Product) => p.salePrice ?? p.price),
          1000
        );
        setPriceRange((prev) => {
          // Keep a narrowed range from the URL; otherwise open to catalog max.
          if (prev[0] > 0 || (prev[1] > 0 && prev[1] < nextMax && prev[1] !== 10000)) {
            return [prev[0], Math.min(prev[1], nextMax) || nextMax];
          }
          return [0, nextMax];
        });
      }
    } catch {
      notificationService.error('Failed to load products');
    } finally {
      setLoading(false);
      setRefreshing(false);
      setPullY(0);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    if (!router.isReady) return;
    void fetchProducts({ soft: initialProducts.length > 0 });
  }, [router.isReady, fetchProducts, initialProducts.length]);

  const onPtrTouchStart = (e: React.TouchEvent) => {
    if (typeof window === 'undefined') return;
    if (window.scrollY > 2 || refreshing) return;
    pullStartY.current = e.touches[0]?.clientY ?? null;
  };

  const onPtrTouchMove = (e: React.TouchEvent) => {
    if (pullStartY.current == null || refreshing) return;
    const y = e.touches[0]?.clientY ?? 0;
    const delta = Math.max(0, Math.min(96, (y - pullStartY.current) * 0.45));
    if (delta > 0 && window.scrollY <= 0) setPullY(delta);
  };

  const onPtrTouchEnd = () => {
    if (pullY > 56 && !refreshing) {
      setRefreshing(true);
      setPullY(48);
      void fetchProducts({ soft: true });
    } else {
      setPullY(0);
    }
    pullStartY.current = null;
  };

  // Get unique categories (fingerprint-merge near-duplicates like T Shirts / Tshirts)
  const categories = useMemo(() => {
    const keyOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');
    const map = new Map<string, string>();
    for (const p of products) {
      const name = (p.category || '').trim();
      if (!name || /^uncategorized$/i.test(name)) continue;
      const key = keyOf(name);
      if (!key) continue;
      const prev = map.get(key);
      if (
        !prev ||
        name.length > prev.length ||
        (name.includes(' ') && !prev.includes(' '))
      ) {
        map.set(key, name);
      }
    }
    return ['all', ...Array.from(map.values()).sort((a, b) => a.localeCompare(b))];
  }, [products]);

  const subcategories = useMemo(() => {
    if (selectedCategory === 'all') return [];
    const want = selectedCategory.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    const names = new Set<string>();
    for (const p of products) {
      const got = (p.category || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
      const sub = (p.subcategory || '').trim();
      if (got === want && sub) names.add(sub);
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [products, selectedCategory]);

  const colorOptions = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      for (const c of p.colors || []) {
        const t = c.trim();
        if (t) set.add(t);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const sizeOptions = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      for (const s of p.sizes || []) {
        const t = s.trim();
        if (t) set.add(t);
      }
    }
    const order = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL', '4XL'];
    return Array.from(set).sort((a, b) => {
      const ia = order.indexOf(a.toUpperCase());
      const ib = order.indexOf(b.toUpperCase());
      if (ia >= 0 && ib >= 0) return ia - ib;
      if (ia >= 0) return -1;
      if (ib >= 0) return 1;
      return a.localeCompare(b, undefined, { numeric: true });
    });
  }, [products]);

  const brandOptions = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      const t = (p.brand || '').trim();
      if (t) set.add(t);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const effectivePrice = (p: Product) => p.salePrice ?? p.price;

  // Filter and sort products
  const filteredAndSortedProducts = useMemo(() => {
    let filtered = products;

    if (selectedCategory !== 'all') {
      const want = selectedCategory.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
      filtered = filtered.filter((p) => {
        const got = (p.category || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
        return got === want;
      });
    }

    if (selectedCategory !== 'all' && selectedSubcategory !== 'all') {
      const wantSub = selectedSubcategory.trim().toLowerCase();
      filtered = filtered.filter((p) => (p.subcategory || '').trim().toLowerCase() === wantSub);
    }

    filtered = filtered.filter((p) => {
      const price = effectivePrice(p);
      return price >= priceRange[0] && price <= priceRange[1];
    });

    if (inStockOnly) {
      filtered = filtered.filter((p) => (p.stock ?? 0) > 0);
    }
    if (onSaleOnly) {
      filtered = filtered.filter((p) => Boolean(p.salePrice && p.salePrice < p.price));
    }
    if (bestSellerOnly) {
      filtered = filtered.filter((p) => Boolean(p.isBestSeller));
    }
    if (selectedColor !== 'all') {
      const want = selectedColor.trim().toLowerCase();
      filtered = filtered.filter((p) =>
        (p.colors || []).some((c) => c.trim().toLowerCase() === want)
      );
    }
    if (selectedSize !== 'all') {
      const want = selectedSize.trim().toLowerCase();
      filtered = filtered.filter((p) =>
        (p.sizes || []).some((s) => s.trim().toLowerCase() === want)
      );
    }
    if (selectedBrand !== 'all') {
      const want = selectedBrand.trim().toLowerCase();
      filtered = filtered.filter((p) => (p.brand || '').trim().toLowerCase() === want);
    }
    if (minRating > 0) {
      filtered = filtered.filter((p) => (p.averageRating ?? 0) >= minRating);
    }

    const sorted = [...filtered].sort((a, b) => {
      switch (sortOption) {
        case 'name-asc':
          return a.name.localeCompare(b.name);
        case 'name-desc':
          return b.name.localeCompare(a.name);
        case 'price-asc':
          return effectivePrice(a) - effectivePrice(b);
        case 'price-desc':
          return effectivePrice(b) - effectivePrice(a);
        case 'newest':
        default: {
          const newestDelta = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          if (newestDelta !== 0) return newestDelta;
          return (b.id || '').localeCompare(a.id || '');
        }
      }
    });

    return sorted;
  }, [
    products,
    selectedCategory,
    selectedSubcategory,
    sortOption,
    priceRange,
    inStockOnly,
    onSaleOnly,
    bestSellerOnly,
    selectedColor,
    selectedSize,
    selectedBrand,
    minRating,
  ]);

  const pagedProducts = useMemo(() => {
    const totalCount = filteredAndSortedProducts.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const safePage = Math.min(Math.max(page, 1), totalPages);
    const start = (safePage - 1) * pageSize;
    return {
      items: filteredAndSortedProducts.slice(start, start + pageSize),
      totalCount,
      totalPages,
      page: safePage,
    };
  }, [filteredAndSortedProducts, page, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [
    selectedCategory,
    selectedSubcategory,
    debouncedSearch,
    sortOption,
    priceRange,
    inStockOnly,
    onSaleOnly,
    bestSellerOnly,
    selectedColor,
    selectedSize,
    selectedBrand,
    minRating,
  ]);

  useEffect(() => {
    if (page > pagedProducts.totalPages) {
      setPage(pagedProducts.totalPages);
    }
  }, [page, pagedProducts.totalPages]);

  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    if (!showFilters || window.matchMedia('(min-width: 640px)').matches) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [showFilters]);

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePageSizeChange = (nextPageSize: number) => {
    setPageSize(nextPageSize);
    setPage(1);
  };

  const maxPrice = Math.max(...products.map((p) => effectivePrice(p)), 1000);

  const setCategory = (category: string) => {
    setSelectedCategory(category);
    setSelectedSubcategory('all');
    setPage(1);
  };

  const clearAllFilters = () => {
    setSelectedCategory('all');
    setSelectedSubcategory('all');
    setSearchInput('');
    setPriceRange([0, maxPrice]);
    setInStockOnly(false);
    setOnSaleOnly(false);
    setBestSellerOnly(false);
    setSelectedColor('all');
    setSelectedSize('all');
    setSelectedBrand('all');
    setMinRating(0);
    setSortOption('newest');
    setShowFilters(false);
    lastWrittenQuery.current = '';
    void router.replace('/products', undefined, { shallow: true, scroll: false });
  };

  const activeFilterCount =
    (selectedCategory !== 'all' ? 1 : 0) +
    (selectedSubcategory !== 'all' ? 1 : 0) +
    (searchInput.trim() ? 1 : 0) +
    (priceRange[0] > 0 || priceRange[1] < maxPrice ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (onSaleOnly ? 1 : 0) +
    (bestSellerOnly ? 1 : 0) +
    (selectedColor !== 'all' ? 1 : 0) +
    (selectedSize !== 'all' ? 1 : 0) +
    (selectedBrand !== 'all' ? 1 : 0) +
    (minRating > 0 ? 1 : 0);

  const categoryLabel =
    selectedCategory !== 'all'
      ? selectedCategory.charAt(0).toUpperCase() + selectedCategory.slice(1)
      : null;

  const urlSearch = typeof router.query.search === 'string' ? router.query.search.trim() : '';
  const searchQuery = searchInput.trim() || urlSearch;
  const pageTitle = searchQuery
    ? brandPageTitle(`Search ${searchQuery} rice`, storeName)
    : categoryLabel
      ? brandPageTitle(`${categoryLabel} rice`, storeName)
      : brandPageTitle('Shop rice packs', storeName);
  const resultLabel = categoryLabel
    ? `${filteredAndSortedProducts.length} in ${categoryLabel}`
    : `${filteredAndSortedProducts.length} products`;

  const filterPanel = (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['In stock', inStockOnly, () => setInStockOnly((v) => !v)],
            ['On sale', onSaleOnly, () => setOnSaleOnly((v) => !v)],
            ['Best sellers', bestSellerOnly, () => setBestSellerOnly((v) => !v)],
          ] as const
        ).map(([label, active, toggle]) => (
          <button
            key={label}
            type="button"
            onClick={toggle}
            className={`touch-manipulation rounded-full px-3.5 py-2.5 text-xs font-semibold transition-colors ${
              active
                ? 'bg-teal-700 text-white'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-600/40'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {colorOptions.length > 0 ? (
        <div>
          <p className="mb-2 text-sm font-semibold text-slate-900">Color</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedColor('all')}
              className={`touch-manipulation rounded-full px-3 py-1.5 text-xs font-semibold ${
                selectedColor === 'all'
                  ? 'bg-teal-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-700'
              }`}
            >
              Any
            </button>
            {colorOptions.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setSelectedColor(c)}
                className={`touch-manipulation rounded-full px-3 py-1.5 text-xs font-semibold ${
                  selectedColor.toLowerCase() === c.toLowerCase()
                    ? 'bg-teal-700 text-white'
                    : 'border border-slate-200 bg-white text-slate-700'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {sizeOptions.length > 0 ? (
        <div>
          <p className="mb-2 text-sm font-semibold text-slate-900">Size</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedSize('all')}
              className={`touch-manipulation rounded-full px-3 py-1.5 text-xs font-semibold ${
                selectedSize === 'all'
                  ? 'bg-teal-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-700'
              }`}
            >
              Any
            </button>
            {sizeOptions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSelectedSize(s)}
                className={`touch-manipulation rounded-full px-3 py-1.5 text-xs font-semibold ${
                  selectedSize.toLowerCase() === s.toLowerCase()
                    ? 'bg-teal-700 text-white'
                    : 'border border-slate-200 bg-white text-slate-700'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {brandOptions.length > 0 ? (
        <div>
          <p className="mb-2 text-sm font-semibold text-slate-900">Brand</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedBrand('all')}
              className={`touch-manipulation rounded-full px-3 py-1.5 text-xs font-semibold ${
                selectedBrand === 'all'
                  ? 'bg-teal-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-700'
              }`}
            >
              Any
            </button>
            {brandOptions.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setSelectedBrand(b)}
                className={`touch-manipulation rounded-full px-3 py-1.5 text-xs font-semibold ${
                  selectedBrand.toLowerCase() === b.toLowerCase()
                    ? 'bg-teal-700 text-white'
                    : 'border border-slate-200 bg-white text-slate-700'
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div>
        <p className="mb-2 text-sm font-semibold text-slate-900">Customer rating</p>
        <div className="flex flex-wrap gap-2">
          {(
            [
              [0, 'Any'],
              [4, '4+'],
              [3, '3+'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={label}
              type="button"
              onClick={() => setMinRating(value)}
              className={`touch-manipulation rounded-full px-3 py-1.5 text-xs font-semibold ${
                minRating === value
                  ? 'bg-teal-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-slate-900">
          Price ({code}) · {format(priceRange[0])} – {format(priceRange[1])}
        </p>
        <div className="mb-3 grid grid-cols-2 gap-3">
          <label className="block text-xs text-slate-500">
            Min
            <input
              type="number"
              min={0}
              max={Math.round(convertFromUsd(priceRange[1]))}
              value={Math.round(convertFromUsd(priceRange[0]))}
              onChange={(e) => {
                const nextUsd = convertToUsd(Math.max(0, Number(e.target.value) || 0));
                setPriceRange([Math.min(nextUsd, priceRange[1]), priceRange[1]]);
              }}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900"
            />
          </label>
          <label className="block text-xs text-slate-500">
            Max
            <input
              type="number"
              min={Math.round(convertFromUsd(priceRange[0]))}
              max={Math.round(convertFromUsd(maxPrice))}
              value={Math.round(convertFromUsd(priceRange[1]))}
              onChange={(e) => {
                const nextUsd = convertToUsd(
                  Math.min(Math.round(convertFromUsd(maxPrice)), Number(e.target.value) || Math.round(convertFromUsd(maxPrice)))
                );
                setPriceRange([priceRange[0], Math.max(nextUsd, priceRange[0])]);
              }}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900"
            />
          </label>
        </div>
        <input
          type="range"
          min={0}
          max={Math.round(convertFromUsd(maxPrice))}
          value={Math.round(convertFromUsd(priceRange[1]))}
          onChange={(e) =>
            setPriceRange([
              priceRange[0],
              Math.max(priceRange[0], convertToUsd(parseInt(e.target.value, 10) || 0)),
            ])
          }
          className="w-full accent-teal-700"
        />
      </div>
    </div>
  );

  return (
    <>
      <SEO
        title={pageTitle}
        description={
          searchQuery
            ? `Search results for ${searchQuery} rice${storeName ? ` from ${storeName}` : ''}.`
            : categoryLabel
              ? `Shop ${categoryLabel} rice${storeName ? ` from ${storeName}` : ''}. Packs from 1 kg to 25 kg.`
              : storeName
                ? `Shop ${storeName} rice online: Basmati, Sona Masoori, brown rice, and heritage packs.`
                : 'Shop rice packs from the live catalog.'
        }
        keywords={storeName ? `${storeName} rice, basmati, Sona Masoori, buy rice online` : 'rice, catalog'}
        noindex={Boolean(searchQuery)}
      />
      <Layout>
      <TrustStrip settings={storefront} />
      <section
        className="pb-8 overflow-x-hidden"
        onTouchStart={onPtrTouchStart}
        onTouchMove={onPtrTouchMove}
        onTouchEnd={onPtrTouchEnd}
        onTouchCancel={onPtrTouchEnd}
      >
        {(pullY > 0 || refreshing) && (
          <div
            className="flex items-center justify-center text-[11px] font-semibold text-teal-800 transition-[height] duration-150"
            style={{ height: refreshing ? 40 : Math.max(0, pullY) }}
            aria-live="polite"
          >
            {refreshing ? 'Refreshing…' : pullY > 56 ? 'Release to refresh' : 'Pull to refresh'}
          </div>
        )}
        <div className="page-shell pt-4">
          <div className="mb-4 border-b border-slate-200 pb-4">
            <nav className="mb-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-500" aria-label="Breadcrumb">
              <Link href="/" className="touch-manipulation hover:text-teal-800">
                Home
              </Link>
              <span aria-hidden>/</span>
              {categoryLabel ? (
                <>
                  <Link href="/products" className="touch-manipulation hover:text-teal-800">
                    Shop rice
                  </Link>
                  <span aria-hidden>/</span>
                  <span className="font-semibold text-slate-800">{categoryLabel}</span>
                </>
              ) : (
                <span className="font-semibold text-slate-800">Shop rice</span>
              )}
            </nav>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 break-words">
                  {searchQuery ? (
                    <>
                      Search <span className="text-teal-700">{searchQuery}</span> rice
                    </>
                  ) : categoryLabel ? (
                    <>
                      {categoryLabel} <span className="text-teal-700">rice</span>
                    </>
                  ) : (
                    <>
                      Shop <span className="text-teal-700">Annviya rice</span>
                    </>
                  )}
                </h1>
                <p className="mt-1 text-sm text-slate-500 tabular-nums">{resultLabel}</p>
                {!searchQuery && !categoryLabel ? (
                  <p className="mt-2 max-w-2xl text-sm text-slate-600">
                    Shop Annviya rice packs: Basmati, Sona Masoori, brown rice, and heritage varieties in 1 kg to 25 kg.
                  </p>
                ) : null}
              </div>
              {categoryLabel ? (
                <button
                  type="button"
                  onClick={() => setCategory('all')}
                  className="touch-manipulation shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-teal-600/40"
                >
                  View all
                </button>
              ) : null}
            </div>
          </div>

          {/* Sticky PLP toolbar — search, categories rail, filter/sort */}
          <div className="sticky-below-nav py-3 mb-4 bg-[#f4f7fa]/95 backdrop-blur-sm border-b border-slate-200 -mx-4 px-4 sm:mx-0 sm:px-0">
            <div className="space-y-3">
              <div className="relative">
                {imageSearch.fileInput}
                <input
                  type="search"
                  placeholder={
                    voice.listening
                      ? 'Listening…'
                      : voice.processing
                        ? 'Understanding…'
                        : imageSearch.processing
                          ? 'Analyzing photo…'
                          : categoryLabel
                            ? `Search in ${categoryLabel}…`
                            : 'Search, speak, or snap…'
                  }
                  value={searchInput}
                  onChange={(e) => {
                    voice.clearError();
                    imageSearch.clearError();
                    setSearchInput(e.target.value);
                  }}
                  className={`w-full pl-10 pr-[5.5rem] py-2.5 text-sm border rounded-xl focus:ring-2 bg-white text-slate-900 placeholder-slate-400 ${
                    voice.listening || imageSearch.processing
                      ? 'border-teal-600/50 focus:ring-teal-600/30 focus:border-teal-600/50'
                      : 'border-slate-200 focus:ring-teal-600/40 focus:border-teal-600/50'
                  }`}
                />
                <svg
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
                <div className="absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-0.5">
                  <ImageSearchButton
                    processing={imageSearch.processing}
                    onClick={imageSearch.openPicker}
                  />
                  <VoiceSearchButton
                    supported={voice.supported}
                    listening={voice.listening}
                    processing={voice.processing}
                    onClick={voice.toggle}
                  />
                </div>
                {imagePreview ? (
                  <div className="mt-2 flex items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imagePreview}
                      alt=""
                      className="h-9 w-9 rounded-lg object-cover ring-1 ring-slate-200"
                    />
                    <p className="text-[11px] text-teal-800/80">Searching from your photo</p>
                    <button
                      type="button"
                      className="text-[11px] font-medium text-slate-500 underline-offset-2 hover:underline"
                      onClick={() => setImagePreview(null)}
                    >
                      Dismiss
                    </button>
                  </div>
                ) : null}
                {voice.error || imageSearch.error ? (
                  <p className="mt-1.5 text-[11px] text-amber-700" role="status">
                    {voice.error || imageSearch.error}
                  </p>
                ) : null}
              </div>

              <div className="scroll-rail sm:flex-wrap sm:overflow-visible -mx-1 px-1">
                {categories.map((category) => {
                  const label = category === 'all' ? 'All' : category.charAt(0).toUpperCase() + category.slice(1);
                  const active = selectedCategory.toLowerCase() === category.toLowerCase();
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setCategory(category)}
                      className={`touch-manipulation shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-teal-700 text-white shadow-sm'
                          : 'border border-slate-200 bg-white text-slate-700 hover:border-teal-600/40'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {subcategories.length > 0 ? (
                <div className="scroll-rail sm:flex-wrap sm:overflow-visible -mx-1 px-1">
                  {['all', ...subcategories].map((sub) => {
                    const label = sub === 'all' ? 'All types' : sub;
                    const active = selectedSubcategory.toLowerCase() === sub.toLowerCase();
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => {
                          setSelectedSubcategory(sub);
                          setPage(1);
                        }}
                        className={`touch-manipulation shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-slate-800 text-white shadow-sm'
                            : 'border border-slate-200 bg-white text-slate-700 hover:border-teal-600/40'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              ) : null}

              <div className="scroll-rail sm:hidden -mx-1 px-1 gap-2">
                {(
                  [
                    ['In stock', inStockOnly, () => setInStockOnly((v) => !v)],
                    ['On sale', onSaleOnly, () => setOnSaleOnly((v) => !v)],
                    ['Best sellers', bestSellerOnly, () => setBestSellerOnly((v) => !v)],
                  ] as const
                ).map(([label, active, toggle]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={toggle}
                    className={`touch-manipulation shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                      active
                        ? 'bg-teal-700 text-white'
                        : 'border border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowFilters(true)}
                  aria-expanded={showFilters}
                  aria-label={
                    activeFilterCount > 0
                      ? `Open filters, ${activeFilterCount} active`
                      : 'Open filters'
                  }
                  className={`touch-manipulation inline-flex min-h-[2.75rem] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold sm:flex-none ${
                    activeFilterCount > 0
                      ? 'border-teal-700/40 bg-teal-50 text-teal-900'
                      : 'border-slate-200 bg-white text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                    />
                  </svg>
                  Filters
                  {activeFilterCount > 0 ? (
                    <span className="rounded-full bg-teal-700 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                      {activeFilterCount}
                    </span>
                  ) : null}
                </button>

                <label className="sr-only" htmlFor="plp-sort">
                  Sort
                </label>
                <select
                  id="plp-sort"
                  value={sortOption}
                  onChange={(e) => setSortOption(e.target.value as SortOption)}
                  className="min-h-[2.75rem] min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-teal-600/40 sm:max-w-[11rem]"
                >
                  <option value="newest">Newest</option>
                  <option value="name-asc">Name A–Z</option>
                  <option value="name-desc">Name Z–A</option>
                  <option value="price-asc">Price ↑</option>
                  <option value="price-desc">Price ↓</option>
                </select>

                <div className="hidden sm:flex items-center gap-0.5 rounded-xl border border-slate-200 bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className={`touch-manipulation rounded-lg p-2 ${
                      viewMode === 'grid' ? 'bg-teal-700 text-white' : 'text-slate-500 hover:text-slate-900'
                    }`}
                    aria-label="Grid view"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM11 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`touch-manipulation rounded-lg p-2 ${
                      viewMode === 'list' ? 'bg-teal-700 text-white' : 'text-slate-500 hover:text-slate-900'
                    }`}
                    aria-label="List view"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                </div>
              </div>

              {activeFilterCount > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {selectedCategory !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setCategory('all')}
                      className="filter-chip-settle touch-manipulation inline-flex items-center gap-1.5 rounded-full border border-teal-700/30 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900"
                    >
                      {categoryLabel}
                      <span aria-hidden>×</span>
                    </button>
                  )}
                  {searchInput.trim() && (
                    <button
                      type="button"
                      onClick={() => setSearchInput('')}
                      className="filter-chip-settle touch-manipulation inline-flex items-center gap-1.5 rounded-full border border-teal-700/30 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900"
                    >
                      “{searchInput.trim()}”
                      <span aria-hidden>×</span>
                    </button>
                  )}
                  {(priceRange[0] > 0 || priceRange[1] < maxPrice) && (
                    <button
                      type="button"
                      onClick={() => setPriceRange([0, maxPrice])}
                      className="filter-chip-settle touch-manipulation inline-flex items-center gap-1.5 rounded-full border border-teal-700/30 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900"
                    >
                      {format(priceRange[0])}–{format(Math.round(priceRange[1]))}
                      <span aria-hidden>×</span>
                    </button>
                  )}
                  {inStockOnly && (
                    <button
                      type="button"
                      onClick={() => setInStockOnly(false)}
                      className="filter-chip-settle touch-manipulation inline-flex items-center gap-1.5 rounded-full border border-teal-700/30 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900"
                    >
                      In stock
                      <span aria-hidden>×</span>
                    </button>
                  )}
                  {onSaleOnly && (
                    <button
                      type="button"
                      onClick={() => setOnSaleOnly(false)}
                      className="filter-chip-settle touch-manipulation inline-flex items-center gap-1.5 rounded-full border border-teal-700/30 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900"
                    >
                      On sale
                      <span aria-hidden>×</span>
                    </button>
                  )}
                  {bestSellerOnly && (
                    <button
                      type="button"
                      onClick={() => setBestSellerOnly(false)}
                      className="filter-chip-settle touch-manipulation inline-flex items-center gap-1.5 rounded-full border border-teal-700/30 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900"
                    >
                      Best sellers
                      <span aria-hidden>×</span>
                    </button>
                  )}
                  {selectedColor !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setSelectedColor('all')}
                      className="filter-chip-settle touch-manipulation inline-flex items-center gap-1.5 rounded-full border border-teal-700/30 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900"
                    >
                      Color: {selectedColor}
                      <span aria-hidden>×</span>
                    </button>
                  )}
                  {selectedSize !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setSelectedSize('all')}
                      className="filter-chip-settle touch-manipulation inline-flex items-center gap-1.5 rounded-full border border-teal-700/30 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900"
                    >
                      Size: {selectedSize}
                      <span aria-hidden>×</span>
                    </button>
                  )}
                  {selectedBrand !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setSelectedBrand('all')}
                      className="filter-chip-settle touch-manipulation inline-flex items-center gap-1.5 rounded-full border border-teal-700/30 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900"
                    >
                      Brand: {selectedBrand}
                      <span aria-hidden>×</span>
                    </button>
                  )}
                  {minRating > 0 && (
                    <button
                      type="button"
                      onClick={() => setMinRating(0)}
                      className="filter-chip-settle touch-manipulation inline-flex items-center gap-1.5 rounded-full border border-teal-700/30 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900"
                    >
                      {minRating}+ stars
                      <span aria-hidden>×</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="touch-manipulation text-xs font-semibold text-teal-800 hover:underline"
                  >
                    Clear all
                  </button>
                </div>
              )}

              {/* Desktop inline filters */}
              {showFilters ? (
                <div className="hidden sm:block rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900">Refine results</p>
                    <button
                      type="button"
                      onClick={() => setShowFilters(false)}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                    >
                      Close
                    </button>
                  </div>
                  {filterPanel}
                  {activeFilterCount > 0 ? (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="mt-4 touch-manipulation rounded-xl border border-teal-700/40 px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50"
                    >
                      Clear filters
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>

          {/* Mobile filter bottom sheet */}
          {showFilters ? (
            <div className="sm:hidden fixed inset-0 z-50 flex flex-col justify-end">
              <button
                type="button"
                className="absolute inset-0 bg-slate-900/40"
                aria-label="Dismiss filters"
                onClick={() => setShowFilters(false)}
              />
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="plp-filter-title"
                className="relative z-10 max-h-[85vh] overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl"
              >
                <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-200" aria-hidden />
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 id="plp-filter-title" className="text-base font-bold text-slate-900">
                    Filters
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowFilters(false)}
                    className="touch-manipulation text-sm font-semibold text-teal-800"
                  >
                    Done
                  </button>
                </div>
                {filterPanel}
                <div className="mt-5 flex gap-2">
                  {activeFilterCount > 0 ? (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="touch-manipulation flex-1 rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-700"
                    >
                      Clear
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setShowFilters(false)}
                    className="touch-manipulation flex-[2] rounded-xl bg-teal-700 py-3 text-sm font-semibold text-white"
                  >
                    Show {filteredAndSortedProducts.length} results
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {/* Products Grid/List — full width, smooth vertical scroll only */}
          <div>
              {loading ? (
                <div className="content-crossfade-in" role="status" aria-busy="true" aria-live="polite">
                  <span className="sr-only">Loading products</span>
                  <ProductGridSkeleton count={pageSize} compact />
                </div>
              ) : filteredAndSortedProducts.length === 0 ? (
                <EmptyState
                  variant="search"
                  title={categoryLabel ? `No ${categoryLabel} matches` : 'No products found'}
                  description={
                    categoryLabel
                      ? 'Try clearing filters or browse best sellers.'
                      : 'Try a different search — or browse what’s selling.'
                  }
                  action={
                    activeFilterCount > 0
                      ? { label: 'Clear filters', onClick: clearAllFilters }
                      : { label: 'Browse best sellers', href: '/best-sellers' }
                  }
                />
              ) : viewMode === 'grid' ? (
                <div className="content-crossfade-in grid grid-auto-fill-catalog gap-4 items-stretch [&>*]:min-w-0">
                  {pagedProducts.items.map((product) => (
                    <ProductCard key={product.id} product={product} compact />
                  ))}
                </div>
              ) : (
                <div className="content-crossfade-in space-y-3">
                  {pagedProducts.items.map((product) => (
                    <div
                      key={product.id}
                      data-product-card
                      className="group bg-white rounded-xl hover:bg-slate-50 transition-colors p-3 sm:p-4 flex flex-col sm:flex-row gap-3 border border-slate-200"
                    >
                      <Link
                        href={productHref(product)}
                        className="relative w-full sm:w-28 shrink-0 rounded-lg overflow-hidden block"
                      >
                        <ProductCardGallery product={product} variant="list" showDots={false} />
                      </Link>
                      <div className="flex-1 min-w-0 flex flex-col">
                        <Link href={productHref(product)} className="block min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                <span className="inline-block px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded">
                                  {product.category}
                                </span>
                                <ProductAudienceBadge product={product} compact />
                              </div>
                              <h3 className="text-sm font-bold text-slate-900 line-clamp-1 group-hover:text-teal-700 transition-colors">
                                {product.name}
                              </h3>
                            </div>
                            <span className="text-base font-bold text-teal-800 shrink-0 tabular-nums">
                              {format(product.salePrice ?? product.price)}
                            </span>
                          </div>
                          <p className="text-slate-500 text-xs line-clamp-2 sm:line-clamp-1">
                            {product.description}
                          </p>
                        </Link>
                        <ProductPurchaseActions product={product} compact />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!loading && pagedProducts.totalCount > 0 && (
                <div className="mt-4 [&>div]:mt-0 [&>div]:p-3 [&>div]:rounded-xl">
                  <Pagination
                  page={pagedProducts.page}
                  pageSize={pageSize}
                  totalCount={pagedProducts.totalCount}
                  totalPages={pagedProducts.totalPages}
                  onPageChange={handlePageChange}
                  onPageSizeChange={handlePageSizeChange}
                  pageSizeOptions={STORE_PAGE_SIZE_OPTIONS}
                  itemLabel="products"
                />
                </div>
              )}
          </div>
        </div>
        <RecentlyViewed className="mt-2" title="Recently viewed" />
      </section>
  </Layout>
    </>
  );
}

export const getServerSideProps: GetServerSideProps<ProductsPageProps> = async ({ query }) => {
  const initialSearch = typeof query.search === 'string' ? query.search.trim() : '';
  try {
    const params = initialSearch ? `?search=${encodeURIComponent(initialSearch)}` : '';
    const response = await fetch(`${getApiBaseUrl()}/products${params}`);
    if (!response.ok) {
      return { props: { initialProducts: [], initialSearch } };
    }
    const data = (await response.json()) as Product[] | { products?: Product[]; Products?: Product[] };
    const initialProducts = Array.isArray(data) ? data : data.products ?? data.Products ?? [];
    return { props: { initialProducts, initialSearch } };
  } catch {
    return { props: { initialProducts: [], initialSearch } };
  }
};
