import apiClient from './apiClient';
import publicApiClient from './publicApiClient';

export type OnboardingProgress = {
  tenantId?: string;
  storeId?: string;
  step: string;
  businessName?: string;
  storeName?: string;
  storeSlug?: string;
  logoUrl?: string;
  primaryColor?: string;
  secondaryColor?: string;
  themeId?: string;
  primaryHostname?: string;
  canPublish: boolean;
  subscriptionActive?: boolean;
  requiresPlan?: boolean;
  planId?: string;
  planName?: string;
  subscriptionStatus?: string;
};

export type ThemeOption = {
  id: string;
  name: string;
  primaryColor: string;
  secondaryColor: string;
  isActive?: boolean;
};

export type StoreDomain = {
  id: string;
  tenantId?: string;
  tenantName?: string;
  hostname: string;
  domainType: string;
  verificationStatus: string;
  isPrimary: boolean;
  status: string;
  verificationToken?: string;
  tlsStatus?: string;
  dnsInstructions?: string;
  tlsInstructions?: string;
};

export type PlatformTenant = {
  id: string;
  name: string;
  slug: string;
  status: string;
  onboardingStep?: string;
  storeName?: string;
  primaryHostname?: string;
  planId?: string;
  planName?: string;
  subscriptionStatus?: string;
  createdAt: string;
  orderCount?: number;
  gmv30d?: number;
  openTicketCount?: number;
};

export type PlatformAuditSnippet = {
  id: string;
  action: string;
  entityType: string;
  entityId?: string;
  actorEmail?: string;
  createdAt: string;
};

export type PlatformOnboardingFunnelStep = {
  step: string;
  count: number;
};

export type PlatformOverview = {
  tenantCount: number;
  activeTenantCount: number;
  suspendedTenantCount: number;
  orderCount30d: number;
  gmv30d: number;
  platformFeeAccrued30d: number;
  openTicketCount: number;
  pendingTlsDomainCount: number;
  unpaidInvoiceCount?: number;
  nearLimitTenantCount?: number;
  topTenantsByGmv: PlatformTenantRevenueRow[];
  recentAudit?: PlatformAuditSnippet[];
  onboardingFunnel?: PlatformOnboardingFunnelStep[];
};

export type PlatformHealthCheck = {
  name: string;
  status: 'ok' | 'warn' | 'error' | string;
  detail: string;
};

export type PlatformHealth = {
  overall: string;
  checkedAt: string;
  checks: PlatformHealthCheck[];
};

export type PlatformTenantNote = {
  id: string;
  tenantId: string;
  body: string;
  authorUserId?: string;
  authorEmail?: string;
  createdAt: string;
  updatedAt?: string;
};

export type PlatformOpsItem = {
  kind: string;
  itemKey?: string;
  severity: 'high' | 'medium' | 'low' | string;
  title: string;
  detail: string;
  tenantId?: string;
  tenantName?: string;
  storeName?: string;
  entityId?: string;
  href: string;
  createdAt?: string;
};

export type PlatformTenantTimelineEvent = {
  kind: string;
  title: string;
  detail?: string;
  at: string;
  actorEmail?: string;
};

export type PlatformOpsInbox = {
  totalCount: number;
  highCount: number;
  items: PlatformOpsItem[];
};

export type PlatformOpsRunJobsResult = {
  renewalsCreated: number;
  graceSuspensions: number;
  dnsTlsUpdated: number;
  feeInvoicesCreated: number;
};

export type PlatformUsageRow = {
  tenantId: string;
  tenantName: string;
  storeName?: string;
  planId: string;
  planName: string;
  productCount: number;
  maxProducts?: number | null;
  domainCount: number;
  maxDomains?: number | null;
  themeCount: number;
  maxThemes?: number | null;
  seatCount?: number;
  maxSeats?: number | null;
  smsSent30d?: number;
  smsCreditsLimit?: number | null;
  feeAccrued30d?: number;
  unpaidInvoiceCount?: number;
  nearLimit: boolean;
  overLimit: boolean;
};

export type PlatformAuditLog = {
  id: string;
  actorUserId?: string;
  actorEmail?: string;
  actorName?: string;
  scope: string;
  action: string;
  entityType: string;
  entityId?: string;
  detailsJson?: string;
  createdAt: string;
};

export type PlatformNotificationSettings = {
  resendApiKeyMasked: string;
  hasResendApiKey: boolean;
  fromEmail: string;
  fromName: string;
  gupshupApiKeyMasked: string;
  hasGupshupApiKey: boolean;
  gupshupAppName: string;
  autoMarkTlsReadyAfterDnsVerify: boolean;
  hasTlsWebhookSecret?: boolean;
  tlsWebhookSecretMasked?: string;
  auditRetentionDays?: number;
  impersonationTtlMinutes?: number;
  billingGraceDays?: number;
  billingDunningEmailEnabled?: boolean;
  supportSlaHours?: number;
  supportSlaNote?: string;
  maintenanceMode?: boolean;
  platformBanner?: string;
  secretsEncryptedAtRest?: boolean;
};

export type PlatformStaffMember = {
  id: string;
  email: string;
  name: string;
  isActive: boolean;
  createdAt: string;
};

export type PlatformDailyRevenuePoint = {
  day: string;
  gmv: number;
  orderCount: number;
};

export type PlatformTenantRevenueRow = {
  tenantId: string;
  tenantName: string;
  storeName?: string;
  planName?: string;
  gmv30d: number;
  orderCount30d: number;
  feeAccrued30d: number;
};

export type PlatformRevenue = {
  gmv30d: number;
  gmvAllTime: number;
  orderCount30d: number;
  orderCountAllTime: number;
  subscriptionMrr: number;
  platformFeeAccrued30d: number;
  currency: string;
  dailyGmv: PlatformDailyRevenuePoint[];
  byTenant: PlatformTenantRevenueRow[];
};

export type PlatformSupportTicket = {
  id: string;
  tenantId: string;
  tenantName: string;
  storeName?: string;
  subject: string;
  body: string;
  status: string;
  priority: string;
  requesterEmail?: string;
  resolutionNote?: string;
  createdAt: string;
  updatedAt?: string;
};

export type StorefrontConfig = {
  tenantId: string;
  storeId: string;
  storeName: string;
  logoUrl?: string;
  primaryColor?: string;
  secondaryColor?: string;
  themeId: string;
  hostname?: string;
  whiteLabel?: boolean;
  giftCardsEnabled?: boolean;
  maintenanceMode?: boolean;
  platformBanner?: string | null;
};

export const platformService = {
  getProgress: () =>
    apiClient.get<OnboardingProgress>('/onboarding/progress').then((r) => r.data),

  listThemes: () =>
    apiClient.get<ThemeOption[]>('/onboarding/themes').then((r) => r.data),

  startStore: (payload: { businessName: string; storeName: string; storeSlug: string }) =>
    apiClient.post<OnboardingProgress>('/onboarding/store', payload).then((r) => r.data),

  updateBusiness: (payload: { businessName: string; businessType?: string }) =>
    apiClient.put<OnboardingProgress>('/onboarding/business', payload).then((r) => r.data),

  updateBranding: (payload: {
    logoUrl?: string;
    primaryColor?: string;
    secondaryColor?: string;
    themeId?: string;
  }) => apiClient.put<OnboardingProgress>('/onboarding/store/branding', payload).then((r) => r.data),

  publish: () =>
    apiClient.post<OnboardingProgress>('/onboarding/store/publish').then((r) => r.data),

  listDomains: () =>
    apiClient.get<StoreDomain[]>('/store-domains').then((r) => r.data),

  addDomain: (hostname: string, isPrimary = false) =>
    apiClient
      .post<StoreDomain>('/store-domains', { hostname, isPrimary })
      .then((r) => r.data),

  verifyDomain: (id: string) =>
    apiClient.post<StoreDomain>(`/store-domains/${id}/verify`).then((r) => r.data),

  setPrimaryDomain: (id: string) =>
    apiClient.post(`/store-domains/${id}/primary`).then((r) => r.data),

  markDomainTlsReady: (id: string) =>
    apiClient.post<StoreDomain>(`/store-domains/${id}/tls-ready`).then((r) => r.data),

  deleteDomain: (id: string) =>
    apiClient.delete(`/store-domains/${id}`).then((r) => r.data),

  getOverview: () =>
    apiClient.get<PlatformOverview>('/platform/overview').then((r) => r.data),

  getOpsInbox: () =>
    apiClient.get<PlatformOpsInbox>('/platform/ops').then((r) => r.data),

  ackOpsItem: (payload: {
    kind: string;
    tenantId?: string;
    entityId?: string;
    hours?: number;
  }) => apiClient.post('/platform/ops/ack', payload).then((r) => r.data),

  snoozeOpsItem: (payload: {
    kind: string;
    tenantId?: string;
    entityId?: string;
    hours?: number;
  }) => apiClient.post('/platform/ops/snooze', payload).then((r) => r.data),

  getTenantTimeline: (tenantId: string, take = 50) =>
    apiClient
      .get<PlatformTenantTimelineEvent[]>(`/platform/tenants/${tenantId}/timeline`, {
        params: { take },
      })
      .then((r) => r.data),

  getHealth: () =>
    apiClient.get<PlatformHealth>('/platform/health').then((r) => r.data),

  listTenantNotes: (tenantId: string) =>
    apiClient
      .get<PlatformTenantNote[]>(`/platform/tenants/${tenantId}/notes`)
      .then((r) => r.data),

  addTenantNote: (tenantId: string, body: string) =>
    apiClient
      .post<PlatformTenantNote>(`/platform/tenants/${tenantId}/notes`, { body })
      .then((r) => r.data),

  updateTenantNote: (tenantId: string, noteId: string, body: string) =>
    apiClient
      .put<PlatformTenantNote>(`/platform/tenants/${tenantId}/notes/${noteId}`, { body })
      .then((r) => r.data),

  deleteTenantNote: (tenantId: string, noteId: string) =>
    apiClient
      .delete(`/platform/tenants/${tenantId}/notes/${noteId}`)
      .then((r) => r.data),

  updateTenant: (
    id: string,
    payload: { businessName: string; storeName?: string }
  ) =>
    apiClient
      .put<PlatformTenant>(`/platform/tenants/${id}`, payload)
      .then((r) => r.data),

  runOpsJobs: (payload?: {
    renewals?: boolean;
    graceSuspensions?: boolean;
    dnsTls?: boolean;
    feeInvoices?: boolean;
  }) =>
    apiClient
      .post<PlatformOpsRunJobsResult>('/platform/ops/run-jobs', payload ?? {})
      .then((r) => r.data),

  resendOwnerInvite: (tenantId: string) =>
    apiClient
      .post<{
        tenantId: string;
        ownerEmail: string;
        inviteLink: string;
        onboardingUrl: string;
        emailSent: boolean;
      }>(`/platform/tenants/${tenantId}/resend-invite`)
      .then((r) => r.data),

  getRevenue: () =>
    apiClient.get<PlatformRevenue>('/platform/revenue').then((r) => r.data),

  listSupportTickets: (params?: { tenantId?: string; status?: string }) =>
    apiClient
      .get<PlatformSupportTicket[]>('/platform/support/tickets', { params })
      .then((r) => r.data),

  createSupportTicket: (payload: {
    tenantId: string;
    subject: string;
    body?: string;
    priority?: string;
    requesterEmail?: string;
  }) =>
    apiClient
      .post<PlatformSupportTicket>('/platform/support/tickets', payload)
      .then((r) => r.data),

  updateSupportTicket: (
    id: string,
    payload: { status?: string; priority?: string; resolutionNote?: string }
  ) =>
    apiClient
      .put<PlatformSupportTicket>(`/platform/support/tickets/${id}`, payload)
      .then((r) => r.data),

  listTenants: () =>
    apiClient.get<PlatformTenant[]>('/platform/tenants').then((r) => r.data),

  provisionTenant: (payload: {
    businessName: string;
    storeName: string;
    storeSlug: string;
    ownerEmail: string;
  }) =>
    apiClient
      .post<{
        tenantId: string;
        storeId: string;
        storeSlug: string;
        hostname: string;
        ownerEmail: string;
        inviteLink: string;
        onboardingUrl: string;
        emailSent: boolean;
      }>('/platform/tenants', payload)
      .then((r) => r.data),

  setTenantStatus: (id: string, status: string) =>
    apiClient.put(`/platform/tenants/${id}/status`, { status }).then((r) => r.data),

  listPlatformDomains: () =>
    apiClient.get<StoreDomain[]>('/platform/domains').then((r) => r.data),

  markPlatformDomainTlsReady: (id: string) =>
    apiClient.post<StoreDomain>(`/platform/domains/${id}/tls-ready`).then((r) => r.data),

  recheckPlatformDomain: (id: string) =>
    apiClient.post<StoreDomain>(`/platform/domains/${id}/recheck`).then((r) => r.data),

  deletePlatformDomain: (id: string) =>
    apiClient.delete(`/platform/domains/${id}`).then((r) => r.data),

  listUsage: () =>
    apiClient.get<PlatformUsageRow[]>('/platform/usage').then((r) => r.data),

  listAudit: (params?: { action?: string; entityType?: string; take?: number }) =>
    apiClient.get<PlatformAuditLog[]>('/platform/audit', { params }).then((r) => r.data),

  getNotificationSettings: () =>
    apiClient
      .get<PlatformNotificationSettings>('/platform/settings/notifications')
      .then((r) => r.data),

  upsertNotificationSettings: (payload: {
    resendApiKey?: string;
    fromEmail?: string;
    fromName?: string;
    gupshupApiKey?: string;
    gupshupAppName?: string;
    autoMarkTlsReadyAfterDnsVerify?: boolean;
    tlsWebhookSecret?: string;
    auditRetentionDays?: number;
    impersonationTtlMinutes?: number;
    billingGraceDays?: number;
    billingDunningEmailEnabled?: boolean;
    supportSlaHours?: number;
    supportSlaNote?: string;
    maintenanceMode?: boolean;
    platformBanner?: string;
  }) =>
    apiClient
      .put<PlatformNotificationSettings>('/platform/settings/notifications', payload)
      .then((r) => r.data),

  listStaff: () =>
    apiClient.get<PlatformStaffMember[]>('/platform/staff').then((r) => r.data),

  inviteStaff: (payload: { email: string; name?: string }) =>
    apiClient.post('/platform/staff/invite', payload).then((r) => r.data),

  deactivateStaff: (id: string) =>
    apiClient.post(`/platform/staff/${id}/deactivate`).then((r) => r.data),

  reactivateStaff: (id: string) =>
    apiClient.post(`/platform/staff/${id}/reactivate`).then((r) => r.data),

  startImpersonation: (tenantId: string) =>
    apiClient
      .post<{ tenantId: string; tenantName: string; expiresAt: string; ttlMinutes: number }>(
        `/platform/tenants/${tenantId}/impersonate`
      )
      .then((r) => r.data),

  exportAuditCsv: async (params?: { action?: string; entityType?: string; take?: number }) => {
    const res = await apiClient.get('/platform/audit/export', {
      params,
      responseType: 'blob',
    });
    return res.data as Blob;
  },

  testEmail: (to: string) =>
    apiClient.post('/platform/settings/test-email', { to }).then((r) => r.data),

  testSms: (to: string) =>
    apiClient.post('/platform/settings/test-sms', { to }).then((r) => r.data),

  listPlatformThemes: () =>
    apiClient.get<ThemeOption[]>('/platform/themes').then((r) => r.data),

  upsertTheme: (payload: ThemeOption & { isActive?: boolean }) =>
    apiClient
      .put<ThemeOption>('/platform/themes', {
        id: payload.id,
        name: payload.name,
        primaryColor: payload.primaryColor,
        secondaryColor: payload.secondaryColor,
        isActive: payload.isActive ?? true,
      })
      .then((r) => r.data),

  setThemeActive: (id: string, isActive: boolean) =>
    apiClient.put(`/platform/themes/${encodeURIComponent(id)}/active`, { isActive }).then((r) => r.data),

  deleteTheme: (id: string) =>
    apiClient.delete(`/platform/themes/${encodeURIComponent(id)}`).then((r) => r.data),

  deleteSupportTicket: (id: string) =>
    apiClient.delete(`/platform/support/tickets/${id}`).then((r) => r.data),

  getStorefrontConfig: () =>
    publicApiClient.get<StorefrontConfig>('/storefront/config').then((r) => r.data),

  /** StoreAdmin: update stores.name (per-tenant display brand). */
  updateStoreIdentity: (storeName: string) =>
    apiClient
      .put<StorefrontConfig>('/storefront/identity', { storeName })
      .then((r) => r.data),
};
