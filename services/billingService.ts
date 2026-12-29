import apiClient from './apiClient';

export type PlanEntitlement = {
  featureKey: string;
  label?: string;
  kind?: 'boolean' | 'limit' | string;
  sortOrder?: number;
  limitValue?: number | null;
  isEnabled: boolean;
  /** Present on tenant subscription entitlements for limit features. */
  used?: number | null;
};

export type PlatformPlan = {
  id: string;
  name: string;
  description?: string;
  monthlyPrice: number;
  yearlyPrice: number;
  currency: string;
  sortOrder: number;
  isActive: boolean;
  entitlements: PlanEntitlement[];
};

export type PlatformAddOn = {
  id: string;
  name: string;
  description?: string;
  monthlyPrice: number;
  currency: string;
  featureKey?: string;
  isActive: boolean;
};

export type FeeConfig = {
  id: string;
  planId?: string;
  feeType: string;
  percent?: number | null;
  flatAmount?: number | null;
  currency: string;
  isActive: boolean;
};

export type ConciergePackage = {
  id: string;
  name: string;
  description?: string;
  price: number;
  currency: string;
  isActive: boolean;
};

export type GatewayProvider = {
  id: string;
  name: string;
  isActive: boolean;
  sortOrder: number;
};

export type GatewayConfig = {
  id: string;
  scope: string;
  tenantId?: string;
  providerId: string;
  publishableKey?: string;
  hasSecret: boolean;
  isActive: boolean;
  isDefault: boolean;
  createdAt: string;
};

export type PlatformInvoice = {
  id: string;
  tenantId: string;
  tenantName?: string;
  invoiceType: string;
  referenceId?: string;
  amount: number;
  currency: string;
  status: string;
  paymentProvider?: string;
  providerPaymentId?: string;
  checkoutUrl?: string;
  paidAt?: string;
  createdAt: string;
};

export type FeatureCatalogItem = {
  featureKey: string;
  label: string;
  kind: 'boolean' | 'limit' | string;
  sortOrder?: number;
  isActive?: boolean;
};

export type TenantSubscription = {
  id: string;
  tenantId: string;
  planId: string;
  planName: string;
  status: string;
  billingInterval: string;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  paymentProvider?: string;
  entitlements: PlanEntitlement[];
  activeAddOns: PlatformAddOn[];
};

export type BillingSummary = {
  subscription: TenantSubscription;
  availablePlans: PlatformPlan[];
  availableAddOns: PlatformAddOn[];
  conciergePackages: ConciergePackage[];
  invoices: PlatformInvoice[];
  payableInvoice?: PlatformInvoice | null;
  feeAccruedPending?: number;
  activeProviderId?: string;
  publishableKey?: string;
};

export type PlatformCollectionsRow = {
  tenantId: string;
  tenantName: string;
  storeName?: string;
  subscriptionStatus: string;
  tenantStatus: string;
  invoiceId: string;
  invoiceType: string;
  amount: number;
  currency: string;
  invoiceStatus: string;
  invoiceCreatedAt: string;
  currentPeriodEnd?: string;
};

export type BillingCheckout = {
  invoiceId: string;
  provider: string;
  checkoutUrl?: string;
  providerOrderId?: string;
  clientSecret?: string;
  publishableKey?: string;
  amount: number;
  currency: string;
};

export const billingService = {
  getCurrent: () => apiClient.get<BillingSummary>('/billing/current').then((r) => r.data),

  listPublicPlans: () => apiClient.get<PlatformPlan[]>('/billing/plans').then((r) => r.data),

  checkout: (payload: {
    kind: string;
    referenceId: string;
    billingInterval?: string;
    returnPath?: string;
  }) => apiClient.post<BillingCheckout>('/billing/checkout', payload).then((r) => r.data),

  payInvoice: (invoiceId: string, returnPath?: string) =>
    apiClient
      .post<BillingCheckout>(`/billing/pay-invoice/${invoiceId}`, null, {
        params: returnPath ? { returnPath } : undefined,
      })
      .then((r) => r.data),

  confirmRazorpay: (payload: {
    invoiceId: string;
    razorpayPaymentId: string;
    razorpayOrderId?: string;
    razorpaySignature?: string;
  }) => apiClient.post('/billing/confirm-razorpay', payload).then((r) => r.data),

  listPlans: () => apiClient.get<PlatformPlan[]>('/platform/plans').then((r) => r.data),

  upsertPlan: (payload: Partial<PlatformPlan> & { id: string; name: string }) =>
    apiClient.put<PlatformPlan>('/platform/plans', payload).then((r) => r.data),

  deletePlan: (id: string) =>
    apiClient.delete(`/platform/plans/${encodeURIComponent(id)}`).then((r) => r.data),

  getFeatureCatalog: (activeOnly = true) =>
    apiClient
      .get<FeatureCatalogItem[]>('/platform/feature-catalog', { params: { activeOnly } })
      .then((r) => r.data),

  upsertFeatureCatalog: (payload: {
    featureKey: string;
    label: string;
    kind: string;
    sortOrder?: number;
    isActive?: boolean;
  }) => apiClient.put<FeatureCatalogItem>('/platform/feature-catalog', payload).then((r) => r.data),

  deleteFeatureCatalog: (featureKey: string) =>
    apiClient
      .delete(`/platform/feature-catalog/${encodeURIComponent(featureKey)}`)
      .then((r) => r.data),

  listAddOns: () => apiClient.get<PlatformAddOn[]>('/platform/add-ons').then((r) => r.data),

  upsertAddOn: (payload: Partial<PlatformAddOn> & { id: string; name: string }) =>
    apiClient.put<PlatformAddOn>('/platform/add-ons', payload).then((r) => r.data),

  deleteAddOn: (id: string) =>
    apiClient.delete(`/platform/add-ons/${encodeURIComponent(id)}`).then((r) => r.data),

  listFees: () => apiClient.get<FeeConfig[]>('/platform/fees').then((r) => r.data),

  upsertFee: (payload: Partial<FeeConfig>) =>
    apiClient.put<FeeConfig>('/platform/fees', payload).then((r) => r.data),

  deleteFee: (id: string) =>
    apiClient.delete(`/platform/fees/${id}`).then((r) => r.data),

  listConcierge: () =>
    apiClient.get<ConciergePackage[]>('/platform/concierge').then((r) => r.data),

  upsertConcierge: (payload: Partial<ConciergePackage> & { id: string; name: string }) =>
    apiClient.put<ConciergePackage>('/platform/concierge', payload).then((r) => r.data),

  listProviders: () =>
    apiClient.get<GatewayProvider[]>('/platform/gateways/providers').then((r) => r.data),

  listGateways: () => apiClient.get<GatewayConfig[]>('/platform/gateways').then((r) => r.data),

  upsertGateway: (payload: {
    id?: string;
    scope: string;
    tenantId?: string;
    providerId: string;
    secretKey?: string;
    webhookSecret?: string;
    publishableKey?: string;
    keyId?: string;
    isActive: boolean;
    isDefault: boolean;
  }) => apiClient.put<GatewayConfig>('/platform/gateways', payload).then((r) => r.data),

  deleteGateway: (id: string) =>
    apiClient.delete(`/platform/gateways/${id}`).then((r) => r.data),

  assignTenantPlan: (tenantId: string, planId: string, billingInterval = 'monthly') =>
    apiClient
      .put(`/platform/tenants/${tenantId}/plan`, { planId, billingInterval, status: 'Active' })
      .then((r) => r.data),

  getTenantBilling: (tenantId: string) =>
    apiClient.get<BillingSummary>(`/platform/tenants/${tenantId}/billing`).then((r) => r.data),

  listInvoices: (params?: { status?: string; tenantId?: string; take?: number }) =>
    apiClient
      .get<PlatformInvoice[]>('/platform/invoices', { params })
      .then((r) => r.data),

  markInvoicePaid: (id: string, providerPaymentId?: string) =>
    apiClient.post(`/platform/invoices/${id}/mark-paid`, { providerPaymentId }).then((r) => r.data),

  cancelInvoice: (id: string) =>
    apiClient.post(`/platform/invoices/${id}/cancel`).then((r) => r.data),

  refundInvoice: (id: string) =>
    apiClient.post(`/platform/invoices/${id}/refund`).then((r) => r.data),

  remindInvoice: (id: string) =>
    apiClient.post(`/platform/invoices/${id}/remind`).then((r) => r.data),

  remindInvoicesBulk: (invoiceIds: string[]) =>
    apiClient
      .post<{ sent: number; failed: number; errors: string[] }>(
        '/platform/invoices/remind-bulk',
        { invoiceIds }
      )
      .then((r) => r.data),

  getInvoiceDetail: (id: string) =>
    apiClient
      .get<{ invoice: PlatformInvoice; html: string }>(`/platform/invoices/${id}`)
      .then((r) => r.data),

  listCollections: (take = 100) =>
    apiClient
      .get<PlatformCollectionsRow[]>('/platform/collections', { params: { take } })
      .then((r) => r.data),

  invoicePendingFees: () =>
    apiClient.post<{ invoicesCreated: number }>('/platform/fees/invoice-pending').then((r) => r.data),
};
