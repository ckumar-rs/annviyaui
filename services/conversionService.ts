import apiClient from './apiClient';

export type AbandonedCartSettings = {
  tenantId: string;
  isEnabled: boolean;
  delayMinutes: number;
  step2DelayMinutes: number;
  step3DelayMinutes: number;
  incentiveMinCartTotal: number;
  emailSubject: string;
  emailIntro: string;
  discountCouponCode?: string;
};

export type AbandonedCartListItem = {
  id: string;
  email: string;
  cartTotal: number;
  currency: string;
  status: string;
  reminderSentAt?: string;
  recoveredAt?: string;
  createdAt: string;
  itemCount: number;
};

export type AbandonedCartLine = {
  productId: string;
  name: string;
  imageUrl?: string;
  unitPrice: number;
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
};

export type AbandonedCartRecover = {
  id: string;
  email: string;
  cartTotal: number;
  currency: string;
  status: string;
  discountCouponCode?: string;
  items: AbandonedCartLine[];
};

export type ProductUpsell = {
  id: string;
  sourceProductId: string;
  targetProductId: string;
  headline?: string;
  sortOrder: number;
  isActive: boolean;
  targetName?: string;
  targetPrice?: number;
  targetImageUrl?: string;
  targetSlug?: string;
};

export type ProductBundleItem = {
  productId: string;
  name: string;
  imageUrl?: string;
  slug?: string;
  unitPrice: number;
  quantity: number;
};

export type ProductBundle = {
  id: string;
  name: string;
  description?: string;
  discountPercent: number;
  isActive: boolean;
  listTotal: number;
  bundleTotal: number;
  items: ProductBundleItem[];
};

export const conversionService = {
  getAbandonedSettings: () =>
    apiClient.get<AbandonedCartSettings>('/conversion/abandoned-cart/settings').then((r) => r.data),

  saveAbandonedSettings: (payload: Omit<AbandonedCartSettings, 'tenantId'>) =>
    apiClient.put<AbandonedCartSettings>('/conversion/abandoned-cart/settings', payload).then((r) => r.data),

  listAbandoned: () =>
    apiClient.get<AbandonedCartListItem[]>('/conversion/abandoned-cart').then((r) => r.data),

  captureAbandoned: (payload: {
    email: string;
    currency?: string;
    phone?: string;
    smsConsent?: boolean;
    whatsappConsent?: boolean;
    items: AbandonedCartLine[];
  }) => apiClient.post('/conversion/abandoned-cart/capture', payload).then((r) => r.data),

  getRecover: (token: string) =>
    apiClient
      .get<AbandonedCartRecover>(`/conversion/abandoned-cart/recover/${encodeURIComponent(token)}`)
      .then((r) => r.data),

  completeRecover: (token: string) =>
    apiClient
      .post(`/conversion/abandoned-cart/recover/${encodeURIComponent(token)}/complete`)
      .then((r) => r.data),

  listUpsellsAdmin: () => apiClient.get<ProductUpsell[]>('/conversion/upsells').then((r) => r.data),

  listUpsellsForProduct: (productId: string, limit = 4) =>
    apiClient
      .get<ProductUpsell[]>(`/conversion/upsells/product/${productId}`, { params: { limit } })
      .then((r) => r.data),

  listUpsellsForCart: (productIds: string[], limit = 3) =>
    apiClient
      .post<ProductUpsell[]>('/conversion/upsells/cart', productIds, { params: { limit } })
      .then((r) => r.data),

  upsertUpsell: (payload: {
    id?: string;
    sourceProductId: string;
    targetProductId: string;
    headline?: string;
    sortOrder?: number;
    isActive?: boolean;
  }) => apiClient.put<ProductUpsell>('/conversion/upsells', payload).then((r) => r.data),

  deleteUpsell: (id: string) => apiClient.delete(`/conversion/upsells/${id}`).then((r) => r.data),

  listBundles: (activeOnly = true) =>
    apiClient.get<ProductBundle[]>('/conversion/bundles', { params: { activeOnly } }).then((r) => r.data),

  listBundlesAdmin: () =>
    apiClient.get<ProductBundle[]>('/conversion/bundles/admin').then((r) => r.data),

  upsertBundle: (payload: {
    id?: string;
    name: string;
    description?: string;
    discountPercent: number;
    isActive?: boolean;
    items: { productId: string; quantity: number }[];
  }) => apiClient.put<ProductBundle>('/conversion/bundles', payload).then((r) => r.data),

  deleteBundle: (id: string) => apiClient.delete(`/conversion/bundles/${id}`).then((r) => r.data),
};
