import apiClient from './apiClient';

export interface Product {
  id: string;
  /** Storefront URL segment (letters, digits, hyphens). */
  slug?: string;
  name: string;
  description: string;
  price: number;
  salePrice?: number;
  imageUrl: string;
  images?: string[];
  /** Optional MP4/WebM storefront clip (also detected from images[]). */
  videoUrl?: string | null;
  /** Optional GLB/GLTF for model-viewer (also detected from images[]). */
  modelUrl?: string | null;
  category: string;
  /** Optional child category, e.g. Plates under Disposable Items. */
  subcategory?: string | null;
  /** Optional maker / brand for PLP facets. */
  brand?: string | null;
  /** Merchant stock-keeping unit (unique across the platform). */
  sku?: string | null;
  /** Scannable UPC/EAN/GTIN. Receive and returns fall back to SKU when blank. */
  barcode?: string | null;
  /** Published review average (1–5); 0 when none. */
  averageRating?: number;
  /** Published review count. */
  reviewCount?: number;
  stock: number;
  colors: string[];
  sizes: string[];
  /** color name → image URL (DB JSON) */
  colorImages?: Record<string, string>;
  /** color name → #hex (DB JSON) — storefront swatches use this only */
  colorHex?: Record<string, string>;
  /** e.g. "wristband" */
  customizationType?: string | null;
  colorSurcharge?: number;
  noSurchargeColors?: string[];
  customizationPolicy?: string | null;
  imageObjectPosition?: string | null;
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  isFeatured?: boolean;
  isActive?: boolean;
  createdAt: string;
  updatedAt: string;
  /** Admin only; null on storefront responses. */
  costPrice?: number | null;
  weightKg?: number | null;
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  publishAt?: string | null;
  variants?: ProductVariantOption[] | null;
}

/** Extra catalog fields accepted by create/update. Empty string or 0 clears a value. */
export interface ProductCatalogInput {
  costPrice?: number;
  weightKg?: number;
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
  seoTitle?: string;
  seoDescription?: string;
  slug?: string;
  publishAt?: string | null;
  clearPublishAt?: boolean;
  variants?: ProductVariantOption[];
  barcode?: string;
  subcategory?: string;
}

export interface ProductStockEvent {
  id: number;
  previousQuantity: number;
  newQuantity: number;
  delta: number;
  reason: string;
  createdAt: string;
}

/** One purchasable color/size combination with its own price, stock and SKU. */
export interface ProductVariantOption {
  id?: string;
  color?: string | null;
  size?: string | null;
  sku?: string | null;
  barcode?: string | null;
  price?: number | null;
  salePrice?: number | null;
  stock: number;
  isActive?: boolean;
}

export type AdminActiveStatusFilter = 'all' | 'active' | 'inactive';

export type ProductStockFilter = 'all' | 'in' | 'low' | 'out';

export type ProductSort =
  | 'newest'
  | 'oldest'
  | 'updated'
  | 'name'
  | 'name_desc'
  | 'price_asc'
  | 'price_desc'
  | 'stock_asc'
  | 'stock_desc';

export interface ProductCatalogSummary {
  total: number;
  active: number;
  inactive: number;
  inStock: number;
  lowStock: number;
  outOfStock: number;
  onSale: number;
  categories: number;
  lowStockThreshold: number;
  categoryNames: string[];
}

export interface BulkProductChanges {
  isActive?: boolean;
  category?: string;
  isFeatured?: boolean;
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  setStock?: number;
  adjustStock?: number;
}

export const productService = {
  async getAll(filters?: {
    category?: string;
    search?: string;
    minPrice?: number;
    maxPrice?: number;
    page?: number;
    pageSize?: number;
    status?: AdminActiveStatusFilter;
    stock?: ProductStockFilter;
    sort?: ProductSort;
    onSale?: boolean;
    includeHiddenCategories?: boolean;
  }): Promise<Product[] | { products: Product[]; totalCount: number; page: number; pageSize: number; totalPages: number }> {
    const response = await apiClient.get<any>('/products', {
      params: filters,
    });
    
    // Check if response is paginated
    if (response.data.products || response.data.Products) {
      return {
        products: response.data.products || response.data.Products || [],
        totalCount: response.data.totalCount || response.data.TotalCount || 0,
        page: response.data.page || response.data.Page || 1,
        pageSize: response.data.pageSize || response.data.PageSize || 10,
        totalPages: response.data.totalPages || response.data.TotalPages || 0,
      };
    }
    
    // Backward compatibility - return array
    return Array.isArray(response.data) ? response.data : [];
  },

  async getSummary(): Promise<ProductCatalogSummary> {
    const response = await apiClient.get<ProductCatalogSummary>('/products/admin/summary');
    return response.data;
  },

  async bulkUpdate(productIds: string[], changes: BulkProductChanges) {
    const response = await apiClient.put<{ message: string; count: number }>('/products/bulk', {
      productIds,
      ...changes,
    });
    return response.data;
  },

  async getNewArrivals(limit: number = 50): Promise<Product[]> {
    const response = await apiClient.get<Product[]>('/products/new-arrivals', {
      params: { limit },
    });
    return response.data;
  },

  async getBestSellers(limit: number = 50): Promise<Product[]> {
    const response = await apiClient.get<Product[]>('/products/best-sellers', {
      params: { limit },
    });
    return response.data;
  },

  /** Load by public slug or legacy GUID (API accepts both). */
  async getByPublicId(publicId: string, options?: { includeHiddenCategories?: boolean }): Promise<Product> {
    const response = await apiClient.get<Product>(
      `/products/${encodeURIComponent(publicId)}`,
      { params: options?.includeHiddenCategories ? { includeHiddenCategories: true } : undefined }
    );
    return response.data;
  },

  /** @deprecated Prefer getByPublicId with slug from productHref. */
  async getById(id: string, options?: { includeHiddenCategories?: boolean }): Promise<Product> {
    return this.getByPublicId(id, options);
  },

  async create(product: {
    name: string;
    description: string;
    price: number;
    salePrice?: number;
    imageUrl: string;
    images?: string[];
    category: string;
    brand?: string | null;
    sku?: string | null;
    stock: number;
    colors?: string[];
    sizes?: string[];
    colorImages?: Record<string, string>;
    colorHex?: Record<string, string>;
    customizationType?: string | null;
    colorSurcharge?: number;
    noSurchargeColors?: string[];
    customizationPolicy?: string | null;
    imageObjectPosition?: string | null;
    isNewArrival?: boolean;
    isBestSeller?: boolean;
    isFeatured?: boolean;
    isActive?: boolean;
  } & ProductCatalogInput) {
    const response = await apiClient.post<Product>('/products', product);
    return response.data;
  },

  async update(id: string, product: {
    name?: string;
    description?: string;
    price?: number;
    salePrice?: number;
    clearSalePrice?: boolean;
    imageUrl?: string;
    images?: string[];
    category?: string;
    brand?: string | null;
    sku?: string | null;
    stock?: number;
    colors?: string[];
    sizes?: string[];
    colorImages?: Record<string, string>;
    colorHex?: Record<string, string>;
    customizationType?: string | null;
    colorSurcharge?: number;
    noSurchargeColors?: string[];
    customizationPolicy?: string | null;
    imageObjectPosition?: string | null;
    isNewArrival?: boolean;
    isBestSeller?: boolean;
    isFeatured?: boolean;
    isActive?: boolean;
  } & ProductCatalogInput) {
    const response = await apiClient.put<Product>(`/products/${id}`, product);
    return response.data;
  },

  async updatePrice(id: string, price?: number, salePrice?: number, clearSalePrice?: boolean) {
    const response = await apiClient.put<Product>(`/products/${id}/price`, {
      price,
      salePrice,
      clearSalePrice,
    });
    return response.data;
  },

  async bulkUpdatePrices(productIds: string[], options: {
    price?: number;
    salePrice?: number;
    adjustmentType?: 'percentage' | 'fixed';
    adjustmentValue?: number;
  }) {
    const response = await apiClient.put<{ message: string; count: number }>('/products/bulk-price', {
      productIds,
      ...options,
    });
    return response.data;
  },

  async getStockHistory(id: string, limit = 50): Promise<ProductStockEvent[]> {
    const response = await apiClient.get<ProductStockEvent[]>(`/products/${id}/stock-history`, {
      params: { limit },
    });
    return response.data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/products/${id}`);
  },
};

