import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { PlatformShell } from '@/components/admin/PlatformShell';
import { SEO } from '@/components/SEO';
import { PlatformPageSkeleton } from '@/components/skeletons/AppSkeletons';
import { useAuth } from '@/context/AuthContext';
import { canManagePlatform } from '@/lib/storeAccess';
import { notificationService } from '@/services/notificationService';
import {
  PlatformTenant,
  StoreDomain,
  ThemeOption,
  platformService,
} from '@/services/platformService';
import {
  ConciergePackage,
  FeatureCatalogItem,
  FeeConfig,
  GatewayConfig,
  GatewayProvider,
  PlanEntitlement,
  PlatformAddOn,
  PlatformPlan,
  billingService,
} from '@/services/billingService';
import { getApiErrorMessage } from '@/lib/apiError';
import {
  formatEntitlementChip,
  humanizeFeatureKey,
  sortEntitlements,
} from '@/lib/entitlements';
import { setImpersonation } from '@/lib/tenantAdminSession';
import { setAuthSurface } from '@/lib/authSurface';
import { EmptyState } from '@/components/platform/EmptyState';
import {
  MoreItem,
  MoreMenu,
  PlatformBtn,
  PlatformPage,
  PlatformPageHeader,
  StatusPill,
} from '@/components/platform/ui';
import { Download, ExternalLink, Plus, Search } from '@/components/platform/icons';
import { AdminDataList, AdminMobileCard } from '@/components/admin/AdminDataList';
import {
  adminFieldGridClassName,
  adminFieldGrid3ClassName,
  adminInputClassName,
  adminLabelClassName,
} from '@/lib/adminFormStyles';

export type PlatformConsoleSection =
  | 'tenants'
  | 'domains'
  | 'themes'
  | 'plans'
  | 'billing'
  | 'gateways';

export function PlatformConsole({ section }: { section: PlatformConsoleSection }) {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const tab = section;
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [tenants, setTenants] = useState<PlatformTenant[]>([]);
  const [domains, setDomains] = useState<StoreDomain[]>([]);
  const [themes, setThemes] = useState<ThemeOption[]>([]);
  const [plans, setPlans] = useState<PlatformPlan[]>([]);
  const [addOns, setAddOns] = useState<PlatformAddOn[]>([]);
  const [fees, setFees] = useState<FeeConfig[]>([]);
  const [concierge, setConcierge] = useState<ConciergePackage[]>([]);
  const [providers, setProviders] = useState<GatewayProvider[]>([]);
  const [gateways, setGateways] = useState<GatewayConfig[]>([]);
  const [themeForm, setThemeForm] = useState({
    id: '',
    name: '',
    primaryColor: '#0F766E',
    secondaryColor: '#5A5D68',
    isActive: true,
  });
  const [planForm, setPlanForm] = useState({
    id: '',
    name: '',
    description: '',
    monthlyPrice: 0,
    yearlyPrice: 0,
    currency: 'INR',
    sortOrder: 0,
    isActive: true,
    entitlements: [] as PlanEntitlement[],
  });
  const [featureCatalog, setFeatureCatalog] = useState<FeatureCatalogItem[]>([]);
  const [domainFilter, setDomainFilter] = useState<'all' | 'pending' | 'tls'>('all');
  const [stepFilter, setStepFilter] = useState('all');
  const [showCreate, setShowCreate] = useState(false);
  const [addOnForm, setAddOnForm] = useState({
    id: '',
    name: '',
    description: '',
    monthlyPrice: 0,
    currency: 'INR',
    featureKey: '',
    isActive: true,
  });
  const [feeForm, setFeeForm] = useState({
    planId: '',
    feeType: 'GmvPercent',
    percent: 1.5,
    currency: 'INR',
    isActive: true,
  });
  const [conciergeForm, setConciergeForm] = useState({
    id: '',
    name: '',
    description: '',
    price: 0,
    currency: 'INR',
    isActive: true,
  });
  const [gatewayForm, setGatewayForm] = useState({
    providerId: 'razorpay',
    scope: 'platform' as 'platform' | 'tenant',
    tenantId: '',
    publishableKey: '',
    keyId: '',
    secretKey: '',
    webhookSecret: '',
    isActive: true,
    isDefault: true,
  });
  const [provisionForm, setProvisionForm] = useState({
    businessName: '',
    storeName: '',
    storeSlug: '',
    ownerEmail: '',
  });
  const [lastInviteLink, setLastInviteLink] = useState<string | null>(null);
  const [tenantSearch, setTenantSearch] = useState('');
  const [tenantStatusFilter, setTenantStatusFilter] = useState('all');
  const [onboardingFilter, setOnboardingFilter] = useState('all');

  const filteredTenants = useMemo(() => {
    const q = tenantSearch.trim().toLowerCase();
    return tenants.filter((t) => {
      if (tenantStatusFilter !== 'all' && t.status !== tenantStatusFilter) return false;
      const step = (t.onboardingStep || '').toLowerCase();
      if (stepFilter !== 'all') {
        if ((t.onboardingStep || '') !== stepFilter) return false;
      } else if (onboardingFilter === 'stuck') {
        if (['published', 'live', 'complete'].includes(step)) return false;
      } else if (onboardingFilter === 'published') {
        if (!['published', 'live', 'complete'].includes(step)) return false;
      }
      if (!q) return true;
      const hay = `${t.name} ${t.slug} ${t.storeName || ''} ${t.primaryHostname || ''} ${t.planName || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [tenants, tenantSearch, tenantStatusFilter, onboardingFilter, stepFilter]);

  const onboardingSteps = useMemo(() => {
    const set = new Set(
      tenants.map((t) => t.onboardingStep).filter((s): s is string => Boolean(s))
    );
    return Array.from(set).sort();
  }, [tenants]);

  const tenantLabel = (tenantId?: string) => {
    if (!tenantId) return null;
    const t = tenants.find((x) => x.id === tenantId);
    if (!t) return tenantId.slice(0, 8) + '…';
    return t.storeName || t.name || t.slug || t.id.slice(0, 8);
  };

  const mergeEntitlements = (existing?: PlanEntitlement[], catalog?: FeatureCatalogItem[]) => {
    const cat = catalog ?? featureCatalog;
    return cat.map((item) => {
      const found = existing?.find((e) => e.featureKey === item.featureKey);
      if (found) return { ...found };
      return {
        featureKey: item.featureKey,
        isEnabled: false,
        limitValue: item.kind === 'limit' ? 0 : 0,
      };
    });
  };

  const load = async () => {
    const [t, d, th, p, a, f, c, pr, g, catalog] = await Promise.all([
      platformService.listTenants(),
      platformService.listPlatformDomains(),
      platformService.listPlatformThemes(),
      billingService.listPlans(),
      billingService.listAddOns(),
      billingService.listFees(),
      billingService.listConcierge(),
      billingService.listProviders(),
      billingService.listGateways(),
      billingService.getFeatureCatalog(),
    ]);
    setTenants(t);
    setDomains(d);
    setThemes(th);
    setPlans(p);
    setAddOns(a);
    setFees(f);
    setConcierge(c);
    setProviders(pr);
    setGateways(g);
    setFeatureCatalog(catalog);
    setPlanForm((prev) =>
      prev.entitlements.length
        ? prev
        : { ...prev, entitlements: mergeEntitlements([], catalog) }
    );
  };

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !canManagePlatform(user)) {
      router.replace(isAuthenticated ? '/' : '/platform/login');
      return;
    }
    load()
      .catch(() => notificationService.error('Failed to load platform data'))
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated, user, router]);

  useEffect(() => {
    if (!router.isReady || tab !== 'tenants') return;
    const q = router.query;
    if (typeof q.q === 'string') setTenantSearch(q.q);
    if (typeof q.status === 'string') setTenantStatusFilter(q.status);
    if (typeof q.step === 'string') {
      setStepFilter(q.step);
      setOnboardingFilter('all');
    }
    if (typeof q.onboarding === 'string') {
      setOnboardingFilter(q.onboarding);
      setStepFilter('all');
    }
  }, [router.isReady, router.query, tab]);

  const setStatus = async (id: string, status: string) => {
    setBusyId(id);
    try {
      await platformService.setTenantStatus(id, status);
      notificationService.success(`Tenant marked ${status}`);
      await load();
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Update failed'));
    } finally {
      setBusyId(null);
    }
  };

  const assignPlan = async (tenantId: string, planId: string) => {
    setBusyId(tenantId);
    try {
      await billingService.assignTenantPlan(tenantId, planId);
      notificationService.success(`Assigned ${planId}`);
      await load();
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Plan assign failed'));
    } finally {
      setBusyId(null);
    }
  };

  const saveTheme = async (e: FormEvent) => {
    e.preventDefault();
    setBusyId('theme');
    try {
      await platformService.upsertTheme(themeForm);
      notificationService.success('Theme saved');
      setThemeForm({ id: '', name: '', primaryColor: '#0F766E', secondaryColor: '#5A5D68', isActive: true });
      await load();
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Theme save failed'));
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading) {
    return (
      <PlatformShell>
        <div className="flex justify-center py-24">
          <PlatformPageSkeleton />
        </div>
      </PlatformShell>
    );
  }

  if (!isAuthenticated || !canManagePlatform(user)) {
    return null;
  }

  if (loading) {
    return (
      <PlatformShell>
        <div className="flex justify-center py-24">
          <PlatformPageSkeleton />
        </div>
      </PlatformShell>
    );
  }

  const pendingTls = domains.filter((d) => d.tlsStatus === 'Pending');

  const titles: Record<PlatformConsoleSection, { title: string; blurb: string }> = {
    tenants: {
      title: 'Tenants',
      blurb:
        'Create stores, invite owners, assign plans, and open a store only for support. Merchants configure their own store after invite.',
    },
    plans: {
      title: 'Plans',
      blurb: 'Define subscription plans and pricing merchants can be assigned to.',
    },
    billing: {
      title: 'Fees & add-ons',
      blurb: 'Platform GMV fees, paid add-ons, and concierge packages.',
    },
    gateways: {
      title: 'Gateways',
      blurb: 'Platform default payment credentials and optional per-tenant overrides.',
    },
    domains: {
      title: pendingTls.length ? `Domains (${pendingTls.length} TLS pending)` : 'Domains',
      blurb: 'Custom domains across all tenants — mark TLS ready when certificates are issued.',
    },
    themes: {
      title: 'Themes',
      blurb: 'Catalog themes available during merchant onboarding.',
    },
  };

  return (
    <PlatformShell>
      <SEO title={`${titles[tab].title} · Platform`} noindex />
      <PlatformPage>
        <PlatformPageHeader
          title={titles[tab].title}
          description={titles[tab].blurb}
          actions={
            tab === 'tenants' ? (
              <PlatformBtn
                variant={showCreate ? 'secondary' : 'primary'}
                onClick={() => setShowCreate((v) => !v)}
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
                {showCreate ? 'Hide form' : 'Create store'}
              </PlatformBtn>
            ) : undefined
          }
        />

        {tab === 'tenants' ? (
          <div className="space-y-5">
            {showCreate ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusyId('provision');
                setLastInviteLink(null);
                try {
                  const result = await platformService.provisionTenant({
                    businessName: provisionForm.businessName.trim(),
                    storeName: provisionForm.storeName.trim(),
                    storeSlug: provisionForm.storeSlug.trim(),
                    ownerEmail: provisionForm.ownerEmail.trim(),
                  });
                  notificationService.success(
                    result.emailSent
                      ? `Store created — onboarding email sent to ${result.ownerEmail}`
                      : `Store created — copy invite link for ${result.ownerEmail}`
                  );
                  setLastInviteLink(result.onboardingUrl || result.inviteLink);
                  setProvisionForm({ businessName: '', storeName: '', storeSlug: '', ownerEmail: '' });
                  setShowCreate(false);
                  await load();
                } catch (err) {
                  notificationService.error(getApiErrorMessage(err, 'Could not create store'));
                } finally {
                  setBusyId(null);
                }
              }}
              className="rounded-lg border border-foreground/10 bg-contrast p-4 space-y-3"
            >
              <h2 className="text-sm font-semibold text-foreground">Create store + invite owner</h2>
              <p className="text-xs text-foreground/55">
                Provisions the tenant and emails an invite. Owner finishes plan + branding on{' '}
                <code className="text-[11px]">/onboarding</code>.
              </p>
              <div className={adminFieldGridClassName}>
                <label className={adminLabelClassName}>
                  Business name
                  <input
                    required
                    className={adminInputClassName}
                    value={provisionForm.businessName}
                    onChange={(e) => setProvisionForm((f) => ({ ...f, businessName: e.target.value }))}
                  />
                </label>
                <label className={adminLabelClassName}>
                  Store display name
                  <input
                    required
                    className={adminInputClassName}
                    value={provisionForm.storeName}
                    onChange={(e) => setProvisionForm((f) => ({ ...f, storeName: e.target.value }))}
                  />
                </label>
                <label className={adminLabelClassName}>
                  Store slug
                  <input
                    required
                    className={adminInputClassName}
                    value={provisionForm.storeSlug}
                    onChange={(e) => setProvisionForm((f) => ({ ...f, storeSlug: e.target.value }))}
                    placeholder="acme-store"
                  />
                </label>
                <label className={adminLabelClassName}>
                  Owner email
                  <input
                    required
                    type="email"
                    className={adminInputClassName}
                    value={provisionForm.ownerEmail}
                    onChange={(e) => setProvisionForm((f) => ({ ...f, ownerEmail: e.target.value }))}
                    placeholder="owner@retailer.com"
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={busyId === 'provision'}
                className="touch-manipulation rounded-xl bg-button text-button-text px-4 py-2.5 text-sm font-semibold disabled:opacity-40"
              >
                Create &amp; send onboarding invite
              </button>
              {lastInviteLink ? (
                <p className="text-xs text-foreground/70 break-all">
                  Invite / onboarding link:{' '}
                  <a href={lastInviteLink} className="text-button font-semibold underline">
                    {lastInviteLink}
                  </a>
                </p>
              ) : null}
            </form>
            ) : null}

            <div className="flex flex-wrap gap-3 items-end">
              <label className="text-sm text-foreground/80 min-w-[12rem] flex-1">
                <span className="inline-flex items-center gap-1">
                  <Search className="h-3.5 w-3.5 text-foreground/40" strokeWidth={2} aria-hidden />
                  Search
                </span>
                <input
                  className={adminInputClassName}
                  value={tenantSearch}
                  onChange={(e) => setTenantSearch(e.target.value)}
                  placeholder="Name, slug, host…"
                />
              </label>
              <label className="text-sm text-foreground/80">
                Status
                <select
                  className={adminInputClassName}
                  value={tenantStatusFilter}
                  onChange={(e) => setTenantStatusFilter(e.target.value)}
                >
                  <option value="all">All</option>
                  <option value="Active">Active</option>
                  <option value="Suspended">Suspended</option>
                  <option value="Pending">Pending</option>
                  <option value="Provisioning">Provisioning</option>
                  <option value="Archived">Archived</option>
                </select>
              </label>
              <label className="text-sm text-foreground/80">
                Onboarding
                <select
                  className={adminInputClassName}
                  value={onboardingFilter}
                  onChange={(e) => {
                    setOnboardingFilter(e.target.value);
                    setStepFilter('all');
                  }}
                >
                  <option value="all">All</option>
                  <option value="stuck">Not published</option>
                  <option value="published">Published</option>
                </select>
              </label>
              <label className="text-sm text-foreground/80">
                Funnel step
                <select
                  className={adminInputClassName}
                  value={stepFilter}
                  onChange={(e) => {
                    setStepFilter(e.target.value);
                    if (e.target.value !== 'all') setOnboardingFilter('all');
                  }}
                >
                  <option value="all">All steps</option>
                  {onboardingSteps.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex flex-wrap items-center gap-3 pb-2">
                <p className="text-xs text-foreground/50">
                  Showing {filteredTenants.length} of {tenants.length}
                </p>
                <button
                  type="button"
                  className="touch-manipulation inline-flex items-center gap-1.5 rounded-md border border-foreground/15 px-3 py-1.5 text-xs font-semibold hover:bg-foreground/5"
                  onClick={() => {
                    const rows = [
                      [
                        'id',
                        'name',
                        'slug',
                        'status',
                        'storeName',
                        'onboardingStep',
                        'planName',
                        'subscriptionStatus',
                        'hostname',
                        'gmv30d',
                        'orderCount',
                        'openTickets',
                        'createdAt',
                      ],
                      ...filteredTenants.map((t) => [
                        t.id,
                        t.name,
                        t.slug,
                        t.status,
                        t.storeName || '',
                        t.onboardingStep || '',
                        t.planName || '',
                        t.subscriptionStatus || '',
                        t.primaryHostname || '',
                        String(t.gmv30d ?? 0),
                        String(t.orderCount ?? 0),
                        String(t.openTicketCount ?? 0),
                        t.createdAt,
                      ]),
                    ];
                    const csv = rows
                      .map((r) =>
                        r
                          .map((c) => `"${String(c).replace(/"/g, '""')}"`)
                          .join(',')
                      )
                      .join('\n');
                    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `tenants-${new Date().toISOString().slice(0, 10)}.csv`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
                  Export CSV
                </button>
              </div>
            </div>

            {tenants.length === 0 ? (
            <EmptyState
              title="No tenants yet"
              description="Create a store and invite the owner to finish onboarding."
            />
          ) : filteredTenants.length === 0 ? (
            <EmptyState
              title="No matches"
              description="Try clearing search or filters."
            />
          ) : (
            <AdminDataList
              mobile={filteredTenants.map((t) => (
                <AdminMobileCard key={t.id}>
                  <div className="flex flex-wrap items-start justify-between gap-2 min-w-0">
                    <button
                      type="button"
                      className="text-left font-medium text-foreground hover:text-button touch-manipulation break-words min-w-0"
                      onClick={() => router.push(`/platform/tenants/${t.id}`)}
                    >
                      {t.name}
                    </button>
                    <StatusPill status={t.status} />
                  </div>
                  <p className="text-[11px] text-foreground/45 truncate mt-0.5">{t.slug}</p>
                  <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1 text-xs text-foreground/65">
                    <p>
                      Plan: {t.planName || t.planId || '—'}
                    </p>
                    <p className="tabular-nums">
                      GMV: ₹{(t.gmv30d ?? 0).toLocaleString()}
                    </p>
                    <p>Onboarding: {t.onboardingStep || '—'}</p>
                    <p>
                      {(t.openTicketCount ?? 0) > 0 ? (
                        <button
                          type="button"
                          className="font-semibold text-button hover:underline touch-manipulation"
                          onClick={() => router.push(`/platform/support?tenantId=${t.id}`)}
                        >
                          {t.openTicketCount} open tickets
                        </button>
                      ) : (
                        'No open tickets'
                      )}
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      className="touch-manipulation rounded-md border border-foreground/15 px-2.5 py-1.5 text-xs font-semibold hover:bg-foreground/5"
                      onClick={() => router.push(`/platform/tenants/${t.id}`)}
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      className="touch-manipulation inline-flex items-center gap-1 rounded-md bg-button text-button-text px-2.5 py-1.5 text-xs font-semibold"
                      disabled={busyId === t.id}
                      onClick={async () => {
                        setBusyId(t.id);
                        try {
                          const session = await platformService.startImpersonation(t.id);
                          setAuthSurface('platform');
                          setImpersonation(session.tenantId, session.tenantName, session.expiresAt);
                          router.push('/admin');
                        } catch (err) {
                          notificationService.error(getApiErrorMessage(err, 'Impersonation failed'));
                        } finally {
                          setBusyId(null);
                        }
                      }}
                    >
                      <ExternalLink className="h-3 w-3" strokeWidth={2} aria-hidden />
                      Store
                    </button>
                    <MoreMenu iconOnly label="Tenant actions">
                      {plans
                        .filter((p) => p.isActive)
                        .map((p) => (
                          <MoreItem
                            key={p.id}
                            disabled={busyId === t.id}
                            onClick={() => void assignPlan(t.id, p.id)}
                          >
                            Plan: {p.name}
                          </MoreItem>
                        ))}
                      <MoreItem
                        disabled={busyId === t.id}
                        onClick={async () => {
                          setBusyId(t.id);
                          try {
                            const r = await platformService.resendOwnerInvite(t.id);
                            setLastInviteLink(r.onboardingUrl || r.inviteLink);
                            notificationService.success(
                              r.emailSent
                                ? `Invite resent to ${r.ownerEmail}`
                                : `Invite ready for ${r.ownerEmail}`
                            );
                          } catch (err) {
                            notificationService.error(
                              getApiErrorMessage(err, 'Resend invite failed')
                            );
                          } finally {
                            setBusyId(null);
                          }
                        }}
                      >
                        Resend invite
                      </MoreItem>
                    </MoreMenu>
                  </div>
                </AdminMobileCard>
              ))}
              desktop={
              <table className="min-w-full text-sm text-left">
                <thead className="bg-foreground/[0.03] text-[11px] uppercase tracking-wide text-foreground/45">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Business</th>
                    <th className="px-3 py-2.5 font-semibold">Onboarding</th>
                    <th className="px-3 py-2.5 font-semibold">Plan</th>
                    <th className="px-3 py-2.5 font-semibold">30d GMV</th>
                    <th className="px-3 py-2.5 font-semibold">Tickets</th>
                    <th className="px-3 py-2.5 font-semibold">Status</th>
                    <th className="px-3 py-2.5 font-semibold">Host</th>
                    <th className="px-3 py-2.5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTenants.map((t) => (
                    <tr key={t.id} className="border-t border-foreground/8 hover:bg-foreground/[0.02]">
                      <td className="px-3 py-2.5 text-foreground break-words max-w-[12rem] min-w-0">
                        <button
                          type="button"
                          className="text-left font-medium hover:text-button touch-manipulation"
                          onClick={() => router.push(`/platform/tenants/${t.id}`)}
                        >
                          {t.name}
                        </button>
                        <div className="text-[11px] text-foreground/45 truncate">{t.slug}</div>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-foreground/60">
                        {t.onboardingStep || '—'}
                      </td>
                      <td className="px-3 py-2.5 text-foreground/75">
                        {t.planName || t.planId || '—'}
                        {t.subscriptionStatus ? (
                          <div className="text-[11px] text-foreground/45">{t.subscriptionStatus}</div>
                        ) : null}
                      </td>
                      <td className="px-3 py-2.5 tabular-nums text-foreground/80">
                        ₹{(t.gmv30d ?? 0).toLocaleString()}
                        <div className="text-[11px] text-foreground/45">{t.orderCount ?? 0} orders</div>
                      </td>
                      <td className="px-3 py-2.5">
                        {(t.openTicketCount ?? 0) > 0 ? (
                          <button
                            type="button"
                            className="text-xs font-semibold text-button hover:underline"
                            onClick={() => router.push(`/platform/support?tenantId=${t.id}`)}
                          >
                            {t.openTicketCount} open
                          </button>
                        ) : (
                          <span className="text-xs text-foreground/40">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusPill status={t.status} />
                      </td>
                      <td className="px-3 py-2.5 text-xs text-foreground/55 break-all max-w-[9rem] min-w-0">
                        {t.primaryHostname || '—'}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            className="touch-manipulation rounded-md border border-foreground/15 px-2.5 py-1 text-xs font-semibold hover:bg-foreground/5"
                            onClick={() => router.push(`/platform/tenants/${t.id}`)}
                          >
                            Open
                          </button>
                          <button
                            type="button"
                            className="touch-manipulation inline-flex items-center gap-1 rounded-md bg-button text-button-text px-2.5 py-1 text-xs font-semibold"
                            disabled={busyId === t.id}
                            onClick={async () => {
                              setBusyId(t.id);
                              try {
                                const session = await platformService.startImpersonation(t.id);
                                setAuthSurface('platform');
                                setImpersonation(session.tenantId, session.tenantName, session.expiresAt);
                                router.push('/admin');
                              } catch (err) {
                                notificationService.error(getApiErrorMessage(err, 'Impersonation failed'));
                              } finally {
                                setBusyId(null);
                              }
                            }}
                          >
                            <ExternalLink className="h-3 w-3" strokeWidth={2} aria-hidden />
                            Store
                          </button>
                          <MoreMenu iconOnly>
                            {plans
                              .filter((p) => p.isActive)
                              .map((p) => (
                                <MoreItem
                                  key={p.id}
                                  disabled={busyId === t.id}
                                  onClick={() => void assignPlan(t.id, p.id)}
                                >
                                  Plan: {p.name}
                                </MoreItem>
                              ))}
                            <MoreItem
                              disabled={busyId === t.id}
                              onClick={async () => {
                                setBusyId(t.id);
                                try {
                                  const r = await platformService.resendOwnerInvite(t.id);
                                  setLastInviteLink(r.onboardingUrl || r.inviteLink);
                                  notificationService.success(
                                    r.emailSent
                                      ? `Invite resent to ${r.ownerEmail}`
                                      : `Invite ready for ${r.ownerEmail}`
                                  );
                                } catch (err) {
                                  notificationService.error(
                                    getApiErrorMessage(err, 'Resend invite failed')
                                  );
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                            >
                              Resend invite
                            </MoreItem>
                            <MoreItem
                              disabled={busyId === t.id || t.status === 'Active'}
                              onClick={() => void setStatus(t.id, 'Active')}
                            >
                              Activate
                            </MoreItem>
                            <MoreItem
                              danger
                              disabled={busyId === t.id || t.status === 'Suspended'}
                              onClick={() => void setStatus(t.id, 'Suspended')}
                            >
                              Suspend
                            </MoreItem>
                            <MoreItem
                              disabled={busyId === t.id || t.status === 'Archived'}
                              onClick={() => {
                                if (
                                  !window.confirm(
                                    `Archive ${t.storeName || t.name}? Domains will be suspended.`
                                  )
                                ) {
                                  return;
                                }
                                void setStatus(t.id, 'Archived');
                              }}
                            >
                              Archive
                            </MoreItem>
                          </MoreMenu>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              }
            />
          )}
          </div>
        ) : null}

        {tab === 'plans' ? (
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusyId('plan');
                try {
                  await billingService.upsertPlan(planForm);
                  notificationService.success('Plan saved');
                  setPlanForm({
                    id: '',
                    name: '',
                    description: '',
                    monthlyPrice: 0,
                    yearlyPrice: 0,
                    currency: 'INR',
                    sortOrder: 0,
                    isActive: true,
                    entitlements: mergeEntitlements([]),
                  });
                  await load();
                } catch (err) {
                  notificationService.error(getApiErrorMessage(err, 'Plan save failed'));
                } finally {
                  setBusyId(null);
                }
              }}
              className="rounded-2xl border border-foreground/10 bg-contrast p-5 space-y-3"
            >
              <h2 className="text-lg font-semibold text-foreground">Add / update plan</h2>
              <div className={adminFieldGridClassName}>
                <label className={adminLabelClassName}>
                  Id
                  <input required className={adminInputClassName} value={planForm.id} onChange={(e) => setPlanForm((f) => ({ ...f, id: e.target.value }))} />
                </label>
                <label className={adminLabelClassName}>
                  Name
                  <input required className={adminInputClassName} value={planForm.name} onChange={(e) => setPlanForm((f) => ({ ...f, name: e.target.value }))} />
                </label>
                <label className="text-sm text-foreground/80 sm:col-span-2">
                  Description
                  <input className={adminInputClassName} value={planForm.description} onChange={(e) => setPlanForm((f) => ({ ...f, description: e.target.value }))} />
                </label>
                <label className={adminLabelClassName}>
                  Monthly (INR)
                  <input type="number" min={0} className={adminInputClassName} value={planForm.monthlyPrice} onChange={(e) => setPlanForm((f) => ({ ...f, monthlyPrice: Number(e.target.value) }))} />
                </label>
                <label className={adminLabelClassName}>
                  Yearly
                  <input type="number" min={0} className={adminInputClassName} value={planForm.yearlyPrice} onChange={(e) => setPlanForm((f) => ({ ...f, yearlyPrice: Number(e.target.value) }))} />
                </label>
                <label className="flex items-center gap-2 text-sm text-foreground/80 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={planForm.isActive}
                    onChange={(e) => setPlanForm((f) => ({ ...f, isActive: e.target.checked }))}
                  />
                  Active
                </label>
              </div>
              <div className="rounded-xl border border-foreground/10 p-3 space-y-2">
                <p className="text-sm font-semibold text-foreground">Entitlements</p>
                {featureCatalog.map((item) => {
                  const ent =
                    planForm.entitlements.find((e) => e.featureKey === item.featureKey) ||
                    ({ featureKey: item.featureKey, isEnabled: false, limitValue: 0 } as PlanEntitlement);
                  return (
                    <div
                      key={item.featureKey}
                      className="flex flex-wrap items-center justify-between gap-2 border-t border-foreground/5 pt-2 first:border-0 first:pt-0"
                    >
                      <label className="flex items-center gap-2 text-sm text-foreground/80">
                        <input
                          type="checkbox"
                          checked={!!ent.isEnabled}
                          onChange={(e) => {
                            const isEnabled = e.target.checked;
                            setPlanForm((f) => ({
                              ...f,
                              entitlements: mergeEntitlements(
                                f.entitlements.map((x) =>
                                  x.featureKey === item.featureKey
                                    ? {
                                        ...x,
                                        isEnabled,
                                        limitValue:
                                          item.kind === 'boolean'
                                            ? isEnabled
                                              ? 1
                                              : 0
                                            : x.limitValue,
                                      }
                                    : x
                                )
                              ),
                            }));
                          }}
                        />
                        {item.label}
                      </label>
                      {item.kind === 'limit' ? (
                        <input
                          type="number"
                          min={0}
                          placeholder="Limit (empty = ∞)"
                          className="w-36 rounded-lg border border-foreground/20 bg-contrast px-2 py-1 text-xs"
                          value={ent.limitValue ?? ''}
                          onChange={(e) => {
                            const raw = e.target.value;
                            const limitValue = raw === '' ? null : Number(raw);
                            setPlanForm((f) => ({
                              ...f,
                              entitlements: mergeEntitlements(
                                f.entitlements.map((x) =>
                                  x.featureKey === item.featureKey
                                    ? { ...x, limitValue, isEnabled: true }
                                    : x
                                )
                              ),
                            }));
                          }}
                        />
                      ) : null}
                    </div>
                  );
                })}
              </div>
              <button type="submit" disabled={busyId === 'plan'} className="touch-manipulation rounded-xl bg-button text-button-text px-4 py-2.5 text-sm font-semibold disabled:opacity-40">
                Save plan
              </button>
            </form>
            <ul className="space-y-3">
              {plans.length === 0 ? (
                <EmptyState title="No plans" description="Create a plan with entitlements above." />
              ) : null}
              {plans.map((p) => (
                <li key={p.id} className="rounded-2xl border border-foreground/10 bg-contrast p-4">
                  <p className="font-semibold text-foreground">
                    {p.name} <span className="text-xs text-foreground/50">({p.id})</span>
                  </p>
                  <p className="text-sm text-foreground/70">
                    {p.currency} {p.monthlyPrice}/mo · {p.yearlyPrice}/yr · {p.isActive ? 'active' : 'inactive'}
                  </p>
                  <p className="text-xs text-foreground/50 mt-1 break-words">
                    {sortEntitlements(p.entitlements ?? [])
                      .filter((e) => e.isEnabled)
                      .map((e) => formatEntitlementChip(e, featureCatalog))
                      .join(' · ') || 'No entitlements'}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-3">
                    <button
                      type="button"
                      className="text-xs text-button"
                      onClick={() =>
                        setPlanForm({
                          id: p.id,
                          name: p.name,
                          description: p.description || '',
                          monthlyPrice: p.monthlyPrice,
                          yearlyPrice: p.yearlyPrice,
                          currency: p.currency,
                          sortOrder: p.sortOrder,
                          isActive: p.isActive,
                          entitlements: mergeEntitlements(p.entitlements),
                        })
                      }
                    >
                      Edit in form
                    </button>
                    <button
                      type="button"
                      className="text-xs text-red-700"
                      disabled={busyId === `del-plan-${p.id}`}
                      onClick={async () => {
                        if (!confirm(`Hard-delete plan ${p.id}?`)) return;
                        setBusyId(`del-plan-${p.id}`);
                        try {
                          await billingService.deletePlan(p.id);
                          notificationService.success('Plan deleted');
                          await load();
                        } catch (err) {
                          notificationService.error(getApiErrorMessage(err, 'Delete failed'));
                        } finally {
                          setBusyId(null);
                        }
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {tab === 'billing' ? (
          <div className="space-y-8">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusyId('addon');
                try {
                  await billingService.upsertAddOn(addOnForm);
                  notificationService.success('Add-on saved');
                  await load();
                } catch (err) {
                  notificationService.error(getApiErrorMessage(err, 'Add-on save failed'));
                } finally {
                  setBusyId(null);
                }
              }}
              className="rounded-2xl border border-foreground/10 bg-contrast p-5 space-y-3"
            >
              <h2 className="text-lg font-semibold text-foreground">Add-ons</h2>
              <div className={adminFieldGridClassName}>
                <label className={adminLabelClassName}>
                  Id
                  <input required className={adminInputClassName} value={addOnForm.id} onChange={(e) => setAddOnForm((f) => ({ ...f, id: e.target.value }))} />
                </label>
                <label className={adminLabelClassName}>
                  Name
                  <input required className={adminInputClassName} value={addOnForm.name} onChange={(e) => setAddOnForm((f) => ({ ...f, name: e.target.value }))} />
                </label>
                <label className={adminLabelClassName}>
                  Monthly
                  <input type="number" min={0} className={adminInputClassName} value={addOnForm.monthlyPrice} onChange={(e) => setAddOnForm((f) => ({ ...f, monthlyPrice: Number(e.target.value) }))} />
                </label>
                <label className={adminLabelClassName}>
                  Feature key
                  <input className={adminInputClassName} value={addOnForm.featureKey} onChange={(e) => setAddOnForm((f) => ({ ...f, featureKey: e.target.value }))} />
                </label>
              </div>
              <button type="submit" disabled={busyId === 'addon'} className="touch-manipulation rounded-xl bg-button text-button-text px-4 py-2 text-sm font-semibold disabled:opacity-40">
                Save add-on
              </button>
              <ul className="text-sm text-foreground/70 space-y-2 pt-2">
                {addOns.length === 0 ? (
                  <li>
                    <EmptyState title="No add-ons" description="Create an add-on to unlock optional features." />
                  </li>
                ) : null}
                {addOns.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {a.name} — {a.currency} {a.monthlyPrice}/mo
                      {a.featureKey ? ` · unlocks ${humanizeFeatureKey(a.featureKey)}` : ''}
                    </span>
                    <button
                      type="button"
                      disabled={busyId === `del-addon-${a.id}`}
                      className="touch-manipulation rounded-lg border border-red-400/40 px-2 py-1 text-xs font-semibold text-red-700 disabled:opacity-40"
                      onClick={async () => {
                        if (!confirm(`Hard-delete add-on ${a.id}?`)) return;
                        setBusyId(`del-addon-${a.id}`);
                        try {
                          await billingService.deleteAddOn(a.id);
                          notificationService.success('Add-on deleted');
                          await load();
                        } catch (err) {
                          notificationService.error(getApiErrorMessage(err, 'Delete failed'));
                        } finally {
                          setBusyId(null);
                        }
                      }}
                    >
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusyId('fee');
                try {
                  await billingService.upsertFee({
                    planId: feeForm.planId || undefined,
                    feeType: feeForm.feeType,
                    percent: feeForm.percent,
                    currency: feeForm.currency,
                    isActive: feeForm.isActive,
                  });
                  notificationService.success('Fee saved');
                  await load();
                } catch (err) {
                  notificationService.error(getApiErrorMessage(err, 'Fee save failed'));
                } finally {
                  setBusyId(null);
                }
              }}
              className="rounded-2xl border border-foreground/10 bg-contrast p-5 space-y-3"
            >
              <h2 className="text-lg font-semibold text-foreground">GMV fee configs</h2>
              <div className={adminFieldGrid3ClassName}>
                <label className={adminLabelClassName}>
                  Plan id
                  <input className={adminInputClassName} value={feeForm.planId} onChange={(e) => setFeeForm((f) => ({ ...f, planId: e.target.value }))} placeholder="growth" />
                </label>
                <label className={adminLabelClassName}>
                  Percent
                  <input type="number" step="0.1" className={adminInputClassName} value={feeForm.percent} onChange={(e) => setFeeForm((f) => ({ ...f, percent: Number(e.target.value) }))} />
                </label>
                <label className={adminLabelClassName}>
                  Type
                  <input className={adminInputClassName} value={feeForm.feeType} onChange={(e) => setFeeForm((f) => ({ ...f, feeType: e.target.value }))} />
                </label>
              </div>
              <button type="submit" disabled={busyId === 'fee'} className="touch-manipulation rounded-xl bg-button text-button-text px-4 py-2 text-sm font-semibold disabled:opacity-40">
                Save fee
              </button>
              <ul className="text-sm text-foreground/70 space-y-2 pt-2">
                {fees.map((f) => (
                  <li key={f.id} className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {f.planId || 'global'} — {f.percent}% ({f.feeType})
                      {f.isActive === false ? ' · inactive' : ''}
                    </span>
                    <button
                      type="button"
                      disabled={busyId === f.id}
                      className="touch-manipulation rounded-lg border border-red-400/40 px-2 py-1 text-xs font-semibold text-red-700 disabled:opacity-40"
                      onClick={async () => {
                        if (!window.confirm('Delete this fee config?')) return;
                        setBusyId(f.id);
                        try {
                          await billingService.deleteFee(f.id);
                          notificationService.success('Fee deleted');
                          await load();
                        } catch (err) {
                          notificationService.error(getApiErrorMessage(err, 'Fee delete failed'));
                        } finally {
                          setBusyId(null);
                        }
                      }}
                    >
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusyId('concierge');
                try {
                  await billingService.upsertConcierge(conciergeForm);
                  notificationService.success('Concierge package saved');
                  await load();
                } catch (err) {
                  notificationService.error(getApiErrorMessage(err, 'Concierge save failed'));
                } finally {
                  setBusyId(null);
                }
              }}
              className="rounded-2xl border border-foreground/10 bg-contrast p-5 space-y-3"
            >
              <h2 className="text-lg font-semibold text-foreground">Concierge packages</h2>
              <div className={adminFieldGridClassName}>
                <label className={adminLabelClassName}>
                  Id
                  <input required className={adminInputClassName} value={conciergeForm.id} onChange={(e) => setConciergeForm((f) => ({ ...f, id: e.target.value }))} />
                </label>
                <label className={adminLabelClassName}>
                  Name
                  <input required className={adminInputClassName} value={conciergeForm.name} onChange={(e) => setConciergeForm((f) => ({ ...f, name: e.target.value }))} />
                </label>
                <label className={adminLabelClassName}>
                  Price
                  <input type="number" min={0} className={adminInputClassName} value={conciergeForm.price} onChange={(e) => setConciergeForm((f) => ({ ...f, price: Number(e.target.value) }))} />
                </label>
              </div>
              <button type="submit" disabled={busyId === 'concierge'} className="touch-manipulation rounded-xl bg-button text-button-text px-4 py-2 text-sm font-semibold disabled:opacity-40">
                Save package
              </button>
              <ul className="text-sm text-foreground/70 space-y-1 pt-2">
                {concierge.map((c) => (
                  <li key={c.id}>
                    {c.name} — {c.currency} {c.price}
                  </li>
                ))}
              </ul>
            </form>
          </div>
        ) : null}

        {tab === 'gateways' ? (
          <div className="space-y-6">
            <ol className="rounded-2xl border border-foreground/10 bg-contrast p-5 space-y-2 text-sm text-foreground/70 list-decimal list-inside">
              <li>
                <span className="font-semibold text-foreground">Platform default</span> — one shared Stripe/Razorpay for all stores that do not have their own keys.
              </li>
              <li>
                <span className="font-semibold text-foreground">Tenant override</span> — attach keys to a specific store; checkout uses that first, then falls back to platform, then env.
              </li>
              <li>
                Store owners only toggle <span className="font-semibold text-foreground">COD</span> under Settings; card turns on automatically when a gateway resolves for that store.
              </li>
            </ol>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (gatewayForm.scope === 'tenant' && !gatewayForm.tenantId) {
                  notificationService.error('Select a tenant for tenant-scoped gateways');
                  return;
                }
                setBusyId('gateway');
                try {
                  await billingService.upsertGateway({
                    scope: gatewayForm.scope,
                    tenantId: gatewayForm.scope === 'tenant' ? gatewayForm.tenantId : undefined,
                    providerId: gatewayForm.providerId,
                    publishableKey: gatewayForm.publishableKey || undefined,
                    keyId: gatewayForm.keyId || gatewayForm.publishableKey || undefined,
                    secretKey: gatewayForm.secretKey || undefined,
                    webhookSecret: gatewayForm.webhookSecret || undefined,
                    isActive: gatewayForm.isActive,
                    isDefault: gatewayForm.isDefault,
                  });
                  notificationService.success(
                    gatewayForm.scope === 'tenant'
                      ? `Gateway saved for ${tenantLabel(gatewayForm.tenantId) || 'tenant'} (secrets are write-only)`
                      : 'Platform gateway saved (secrets are write-only)'
                  );
                  setGatewayForm((f) => ({ ...f, secretKey: '', webhookSecret: '' }));
                  await load();
                } catch (err) {
                  notificationService.error(getApiErrorMessage(err, 'Gateway save failed'));
                } finally {
                  setBusyId(null);
                }
              }}
              className="rounded-2xl border border-foreground/10 bg-contrast p-5 space-y-3"
            >
              <h2 className="text-lg font-semibold text-foreground">Configure payment gateway</h2>
              <p className="text-sm text-foreground/60">
                Default for India: Razorpay. Stripe remains available. Env keys are fallback only when no DB
                config exists.
              </p>
              <div className={adminFieldGridClassName}>
                <label className={adminLabelClassName}>
                  Provider
                  <select
                    className={adminInputClassName}
                    value={gatewayForm.providerId}
                    onChange={(e) => setGatewayForm((f) => ({ ...f, providerId: e.target.value }))}
                  >
                    {providers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={adminLabelClassName}>
                  Scope
                  <select
                    className={adminInputClassName}
                    value={gatewayForm.scope}
                    onChange={(e) => {
                      const scope = e.target.value as 'platform' | 'tenant';
                      setGatewayForm((f) => ({
                        ...f,
                        scope,
                        tenantId: scope === 'platform' ? '' : f.tenantId,
                      }));
                    }}
                  >
                    <option value="platform">Platform (all stores)</option>
                    <option value="tenant">Tenant (one store)</option>
                  </select>
                </label>
                {gatewayForm.scope === 'tenant' ? (
                  <label className="text-sm text-foreground/80 sm:col-span-2">
                    Tenant / store
                    <select
                      required
                      className={adminInputClassName}
                      value={gatewayForm.tenantId}
                      onChange={(e) => setGatewayForm((f) => ({ ...f, tenantId: e.target.value }))}
                    >
                      <option value="">Select store…</option>
                      {tenants.map((t) => (
                        <option key={t.id} value={t.id}>
                          {(t.storeName || t.name || t.slug) +
                            (t.primaryHostname ? ` · ${t.primaryHostname}` : '') +
                            ` (${t.slug})`}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
                <label className={adminLabelClassName}>
                  Publishable / Key Id
                  <input
                    className={adminInputClassName}
                    value={gatewayForm.publishableKey}
                    onChange={(e) => setGatewayForm((f) => ({ ...f, publishableKey: e.target.value, keyId: e.target.value }))}
                    placeholder="rzp_test_… or pk_…"
                  />
                </label>
                <label className={adminLabelClassName}>
                  Secret key
                  <input
                    type="password"
                    className={adminInputClassName}
                    value={gatewayForm.secretKey}
                    onChange={(e) => setGatewayForm((f) => ({ ...f, secretKey: e.target.value }))}
                    placeholder="Leave blank to keep existing"
                    autoComplete="new-password"
                  />
                </label>
                <label className="text-sm text-foreground/80 sm:col-span-2">
                  Webhook secret
                  <input
                    type="password"
                    className={adminInputClassName}
                    value={gatewayForm.webhookSecret}
                    onChange={(e) => setGatewayForm((f) => ({ ...f, webhookSecret: e.target.value }))}
                    placeholder="Optional"
                    autoComplete="new-password"
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 text-sm text-foreground/80">
                <input
                  type="checkbox"
                  checked={gatewayForm.isDefault}
                  onChange={(e) => setGatewayForm((f) => ({ ...f, isDefault: e.target.checked }))}
                />
                {gatewayForm.scope === 'tenant'
                  ? 'Set as default gateway for this tenant'
                  : 'Set as default platform gateway'}
              </label>
              <button
                type="submit"
                disabled={busyId === 'gateway' || (gatewayForm.scope === 'tenant' && !gatewayForm.tenantId)}
                className="touch-manipulation rounded-xl bg-button text-button-text px-4 py-2.5 text-sm font-semibold disabled:opacity-40"
              >
                Save gateway
              </button>
            </form>
            <ul className="space-y-3">
              {gateways.map((g) => (
                <li
                  key={g.id}
                  className="rounded-2xl border border-foreground/10 bg-contrast p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">
                      {g.providerId}{' '}
                      {g.isDefault ? <span className="text-xs text-emerald-700">default</span> : null}
                    </p>
                    <p className="text-xs text-foreground/60">
                      {g.scope === 'tenant'
                        ? `tenant · ${tenantLabel(g.tenantId) || g.tenantId || '—'}`
                        : 'platform'}
                      {' · '}
                      {g.isActive ? 'active' : 'inactive'} · secret {g.hasSecret ? 'set' : 'missing'}
                      {g.publishableKey ? ` · ${g.publishableKey.slice(0, 12)}…` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === g.id}
                    className="touch-manipulation shrink-0 rounded-lg border border-red-400/40 px-3 py-2 text-sm font-semibold text-red-700 disabled:opacity-40"
                    onClick={async () => {
                      if (!window.confirm(`Delete ${g.providerId} ${g.scope} gateway config?`)) return;
                      setBusyId(g.id);
                      try {
                        await billingService.deleteGateway(g.id);
                        notificationService.success('Gateway deleted');
                        await load();
                      } catch (err) {
                        notificationService.error(getApiErrorMessage(err, 'Gateway delete failed'));
                      } finally {
                        setBusyId(null);
                      }
                    }}
                  >
                    Delete
                  </button>
                </li>
              ))}
              {gateways.length === 0 ? (
                <p className="text-foreground/60 text-sm">No DB gateway configs yet — env fallback may still apply.</p>
              ) : null}
            </ul>
          </div>
        ) : null}

        {tab === 'domains' ? (
          <div className="space-y-4">
            <p className="text-sm text-foreground/60">
              Background poller rechecks DNS every ~5 minutes. Auto TLS-ready is controlled in Settings.
              Host issues certificates — mark Ready only after HTTPS works. Playbook:{' '}
              <code className="text-xs break-all">docs/CUSTOM_DOMAIN_TLS.md</code>.
            </p>
            <div className="flex flex-wrap gap-2">
              {(['all', 'pending', 'tls'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setDomainFilter(f)}
                  className={`touch-manipulation rounded-xl px-3 py-2 text-sm font-semibold ${
                    domainFilter === f
                      ? 'bg-button text-button-text'
                      : 'border border-foreground/20 text-foreground/80'
                  }`}
                >
                  {f === 'all' ? 'All' : f === 'pending' ? 'DNS pending' : 'TLS pending'}
                </button>
              ))}
            </div>
            {domains.filter((d) => {
              if (domainFilter === 'pending') return d.verificationStatus !== 'Verified';
              if (domainFilter === 'tls') return d.tlsStatus === 'Pending';
              return true;
            }).length === 0 ? (
              <EmptyState
                title="No domains match"
                description="Merchants add custom domains from store admin; they appear here for TLS ops."
              />
            ) : (
              <ul className="space-y-3">
                {domains
                  .filter((d) => {
                    if (domainFilter === 'pending') return d.verificationStatus !== 'Verified';
                    if (domainFilter === 'tls') return d.tlsStatus === 'Pending';
                    return true;
                  })
                  .map((d) => (
                  <li key={d.id} className="rounded-2xl border border-foreground/10 bg-contrast p-4 space-y-2 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground break-words">{d.hostname}</p>
                        <p className="text-xs text-foreground/60">
                          {d.tenantName || d.tenantId} · {d.domainType} · {d.verificationStatus} · TLS{' '}
                          {d.tlsStatus || '—'}
                          {d.isPrimary ? ' · primary' : ''}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busyId === d.id}
                          className="touch-manipulation rounded-lg border border-foreground/20 px-3 py-2 text-sm font-semibold disabled:opacity-40"
                          onClick={async () => {
                            setBusyId(d.id);
                            try {
                              await platformService.recheckPlatformDomain(d.id);
                              notificationService.success('Recheck complete');
                              await load();
                            } catch (err) {
                              notificationService.error(getApiErrorMessage(err, 'Recheck failed'));
                            } finally {
                              setBusyId(null);
                            }
                          }}
                        >
                          Recheck DNS
                        </button>
                        {d.tlsStatus === 'Pending' ? (
                          <button
                            type="button"
                            disabled={busyId === d.id}
                            className="touch-manipulation rounded-lg bg-button text-button-text px-3 py-2 text-sm font-semibold disabled:opacity-40"
                            onClick={async () => {
                              setBusyId(d.id);
                              try {
                                await platformService.markPlatformDomainTlsReady(d.id);
                                notificationService.success('TLS marked ready');
                                await load();
                              } catch (err) {
                                notificationService.error(getApiErrorMessage(err, 'TLS update failed'));
                              } finally {
                                setBusyId(null);
                              }
                            }}
                          >
                            Mark TLS ready
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={busyId === d.id}
                          className="touch-manipulation rounded-lg border border-red-400/40 px-3 py-2 text-sm font-semibold text-red-700 disabled:opacity-40"
                          onClick={async () => {
                            if (!window.confirm(`Delete domain ${d.hostname}?`)) return;
                            setBusyId(d.id);
                            try {
                              await platformService.deletePlatformDomain(d.id);
                              notificationService.success('Domain deleted');
                              await load();
                            } catch (err) {
                              notificationService.error(getApiErrorMessage(err, 'Domain delete failed'));
                            } finally {
                              setBusyId(null);
                            }
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    {d.tlsInstructions ? (
                      <p className="text-xs text-amber-200/90 break-words">{d.tlsInstructions}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}

        {tab === 'themes' ? (
          <div className="space-y-6">
            <form onSubmit={saveTheme} className="rounded-2xl border border-foreground/10 bg-contrast p-5 space-y-3">
              <h2 className="text-lg font-semibold text-foreground">Add / update theme</h2>
              <div className={adminFieldGridClassName}>
                <label className={adminLabelClassName}>
                  Id (slug)
                  <input required className={adminInputClassName} value={themeForm.id} onChange={(e) => setThemeForm((f) => ({ ...f, id: e.target.value }))} placeholder="teal" />
                </label>
                <label className={adminLabelClassName}>
                  Name
                  <input required className={adminInputClassName} value={themeForm.name} onChange={(e) => setThemeForm((f) => ({ ...f, name: e.target.value }))} />
                </label>
                <label className={adminLabelClassName}>
                  Primary
                  <input required className={adminInputClassName} value={themeForm.primaryColor} onChange={(e) => setThemeForm((f) => ({ ...f, primaryColor: e.target.value }))} />
                </label>
                <label className={adminLabelClassName}>
                  Secondary
                  <input required className={adminInputClassName} value={themeForm.secondaryColor} onChange={(e) => setThemeForm((f) => ({ ...f, secondaryColor: e.target.value }))} />
                </label>
              </div>
              <button type="submit" disabled={busyId === 'theme'} className="touch-manipulation rounded-xl bg-button text-button-text px-4 py-2.5 text-sm font-semibold disabled:opacity-40">
                Save theme
              </button>
            </form>
            <ul className="space-y-3">
              {themes.map((th) => (
                <li key={th.id} className="rounded-2xl border border-foreground/10 bg-contrast p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="min-w-0 flex items-center gap-3">
                    <span className="h-8 w-8 rounded-lg shrink-0 border border-white/20" style={{ background: th.primaryColor }} />
                    <div>
                      <p className="font-semibold text-foreground">
                        {th.name} <span className="text-foreground/50 text-xs">({th.id})</span>
                      </p>
                      <p className="text-xs text-foreground/60">
                        {th.primaryColor} / {th.secondaryColor} · {th.isActive === false ? 'inactive' : 'active'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button
                      type="button"
                      className="touch-manipulation rounded-lg border border-foreground/20 px-3 py-2 text-sm"
                      onClick={() => {
                        setThemeForm({
                          id: th.id,
                          name: th.name,
                          primaryColor: th.primaryColor,
                          secondaryColor: th.secondaryColor,
                          isActive: th.isActive !== false,
                        });
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      Edit in form
                    </button>
                    <button
                      type="button"
                      disabled={busyId === th.id}
                      className="touch-manipulation rounded-lg border border-foreground/20 px-3 py-2 text-sm disabled:opacity-40"
                      onClick={async () => {
                        setBusyId(th.id);
                        try {
                          await platformService.setThemeActive(th.id, th.isActive === false);
                          await load();
                        } catch (err) {
                          notificationService.error(getApiErrorMessage(err, 'Theme update failed'));
                        } finally {
                          setBusyId(null);
                        }
                      }}
                    >
                      {th.isActive === false ? 'Activate' : 'Deactivate'}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === th.id}
                      className="touch-manipulation rounded-lg border border-red-400/40 px-3 py-2 text-sm font-semibold text-red-700 disabled:opacity-40"
                      onClick={async () => {
                        if (!window.confirm(`Delete theme ${th.id}?`)) return;
                        setBusyId(th.id);
                        try {
                          await platformService.deleteTheme(th.id);
                          notificationService.success('Theme deleted');
                          await load();
                        } catch (err) {
                          notificationService.error(getApiErrorMessage(err, 'Theme delete failed'));
                        } finally {
                          setBusyId(null);
                        }
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </PlatformPage>
    </PlatformShell>
  );
}
