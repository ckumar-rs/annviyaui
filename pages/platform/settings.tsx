import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { PlatformShell } from '@/components/admin/PlatformShell';
import { EmptyState } from '@/components/platform/EmptyState';
import { SEO } from '@/components/SEO';
import { PlatformPageSkeleton } from '@/components/skeletons/AppSkeletons';
import { useAuth } from '@/context/AuthContext';
import { canManagePlatform } from '@/lib/storeAccess';
import { getApiErrorMessage } from '@/lib/apiError';
import { notificationService } from '@/services/notificationService';
import {
  PlatformNotificationSettings,
  PlatformStaffMember,
  platformService,
} from '@/services/platformService';
import { FeatureCatalogItem, billingService } from '@/services/billingService';

const inputClass =
  'mt-1 w-full rounded-xl border border-foreground/20 bg-contrast text-foreground px-3 py-2';

const TABS = [
  { id: 'providers', label: 'Email & SMS' },
  { id: 'operations', label: 'Operations' },
  { id: 'storefront', label: 'Storefront' },
  { id: 'features', label: 'Features' },
  { id: 'staff', label: 'Staff' },
] as const;

type TabId = (typeof TABS)[number]['id'];

export default function PlatformSettingsPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [settings, setSettings] = useState<PlatformNotificationSettings | null>(null);
  const [staff, setStaff] = useState<PlatformStaffMember[]>([]);
  const [catalog, setCatalog] = useState<FeatureCatalogItem[]>([]);
  const [form, setForm] = useState({
    resendApiKey: '',
    fromEmail: '',
    fromName: '',
    gupshupApiKey: '',
    gupshupAppName: '',
    autoMarkTlsReadyAfterDnsVerify: true,
    tlsWebhookSecret: '',
    auditRetentionDays: 90,
    impersonationTtlMinutes: 60,
    billingGraceDays: 7,
    billingDunningEmailEnabled: true,
    supportSlaHours: 24,
    supportSlaNote: '',
    maintenanceMode: false,
    platformBanner: '',
  });
  const [invite, setInvite] = useState({ email: '', name: '' });
  const [testEmail, setTestEmail] = useState('');
  const [testSms, setTestSms] = useState('');
  const [featureForm, setFeatureForm] = useState({
    featureKey: '',
    label: '',
    kind: 'boolean',
    sortOrder: 0,
    isActive: true,
  });

  const tab: TabId = useMemo(() => {
    const q = router.query.tab;
    if (typeof q === 'string' && TABS.some((t) => t.id === q)) return q as TabId;
    return 'providers';
  }, [router.query.tab]);

  const setTab = (next: TabId) => {
    void router.replace(
      { pathname: '/platform/settings', query: { tab: next } },
      undefined,
      { shallow: true }
    );
  };

  const load = async () => {
    const [s, st, cat] = await Promise.all([
      platformService.getNotificationSettings(),
      platformService.listStaff(),
      billingService.getFeatureCatalog(false),
    ]);
    setSettings(s);
    setStaff(st);
    setCatalog(cat);
    setForm({
      resendApiKey: '',
      fromEmail: s.fromEmail || '',
      fromName: s.fromName || '',
      gupshupApiKey: '',
      gupshupAppName: s.gupshupAppName || '',
      autoMarkTlsReadyAfterDnsVerify: s.autoMarkTlsReadyAfterDnsVerify,
      tlsWebhookSecret: '',
      auditRetentionDays: s.auditRetentionDays ?? 90,
      impersonationTtlMinutes: s.impersonationTtlMinutes ?? 60,
      billingGraceDays: s.billingGraceDays ?? 7,
      billingDunningEmailEnabled: s.billingDunningEmailEnabled ?? true,
      supportSlaHours: s.supportSlaHours ?? 24,
      supportSlaNote: s.supportSlaNote ?? '',
      maintenanceMode: s.maintenanceMode ?? false,
      platformBanner: s.platformBanner ?? '',
    });
  };

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !canManagePlatform(user)) {
      router.replace(isAuthenticated ? '/' : '/platform/login');
      return;
    }
    load()
      .catch((err) => notificationService.error(getApiErrorMessage(err, 'Failed to load settings')))
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated, user, router]);

  const saveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload: Parameters<typeof platformService.upsertNotificationSettings>[0] = {
        fromEmail: form.fromEmail,
        fromName: form.fromName,
        gupshupAppName: form.gupshupAppName,
        autoMarkTlsReadyAfterDnsVerify: form.autoMarkTlsReadyAfterDnsVerify,
        auditRetentionDays: form.auditRetentionDays,
        impersonationTtlMinutes: form.impersonationTtlMinutes,
        billingGraceDays: form.billingGraceDays,
        billingDunningEmailEnabled: form.billingDunningEmailEnabled,
        supportSlaHours: form.supportSlaHours,
        supportSlaNote: form.supportSlaNote,
        maintenanceMode: form.maintenanceMode,
        platformBanner: form.platformBanner,
      };
      if (form.resendApiKey.trim()) payload.resendApiKey = form.resendApiKey.trim();
      if (form.gupshupApiKey.trim()) payload.gupshupApiKey = form.gupshupApiKey.trim();
      if (form.tlsWebhookSecret.trim()) payload.tlsWebhookSecret = form.tlsWebhookSecret.trim();
      const next = await platformService.upsertNotificationSettings(payload);
      setSettings(next);
      setForm((f) => ({ ...f, resendApiKey: '', gupshupApiKey: '', tlsWebhookSecret: '' }));
      notificationService.success('Settings saved');
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Save failed'));
    } finally {
      setBusy(false);
    }
  };

  if (authLoading || loading) {
    return (
      <PlatformShell>
        <div className="flex justify-center py-24">
          <PlatformPageSkeleton variant="form" />
        </div>
      </PlatformShell>
    );
  }

  return (
    <PlatformShell>
      <SEO title="Platform settings" noindex />
      <div className="page-shell py-8 max-w-3xl mx-auto px-4 overflow-x-hidden space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground mt-2 mb-2">Settings</h1>
          <p className="text-foreground/70">
            Providers, TLS, audit, feature catalog, and platform staff.
            {settings?.secretsEncryptedAtRest ? ' Secrets are encrypted at rest.' : ''}
          </p>
        </div>

        <div
          className="flex gap-1 overflow-x-auto border-b border-foreground/10 pb-px -mx-1 px-1"
          role="tablist"
          aria-label="Settings sections"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={`touch-manipulation shrink-0 rounded-t-lg px-3 py-2 text-sm font-semibold ${
                tab === t.id
                  ? 'bg-contrast text-foreground border border-foreground/10 border-b-contrast -mb-px'
                  : 'text-foreground/60 hover:text-foreground'
              }`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'providers' ? (
          <form onSubmit={saveSettings} className="rounded-2xl border border-foreground/10 bg-contrast p-5 space-y-4">
            <h2 className="text-lg font-semibold text-foreground">Email (Resend)</h2>
            <label className="block text-sm text-foreground/80">
              API key {settings?.hasResendApiKey ? `(set: ${settings.resendApiKeyMasked})` : '(not set)'}
              <input
                type="password"
                autoComplete="off"
                className={inputClass}
                placeholder="Leave blank to keep current"
                value={form.resendApiKey}
                onChange={(e) => setForm((f) => ({ ...f, resendApiKey: e.target.value }))}
              />
            </label>
            <label className="block text-sm text-foreground/80">
              From name
              <input
                className={inputClass}
                value={form.fromName}
                onChange={(e) => setForm((f) => ({ ...f, fromName: e.target.value }))}
              />
            </label>
            <label className="block text-sm text-foreground/80">
              From email
              <input
                type="email"
                className={inputClass}
                value={form.fromEmail}
                onChange={(e) => setForm((f) => ({ ...f, fromEmail: e.target.value }))}
              />
            </label>
            <div className="flex flex-wrap gap-2 items-end">
              <label className="text-sm text-foreground/80 flex-1 min-w-[12rem]">
                Test email to
                <input
                  type="email"
                  className={inputClass}
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                />
              </label>
              <button
                type="button"
                disabled={busy || !testEmail}
                className="touch-manipulation rounded-xl border border-foreground/20 px-3 py-2 text-sm font-semibold disabled:opacity-40"
                onClick={async () => {
                  setBusy(true);
                  try {
                    await platformService.testEmail(testEmail);
                    notificationService.success('Test email sent');
                  } catch (err) {
                    notificationService.error(getApiErrorMessage(err, 'Test email failed'));
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Send test
              </button>
            </div>

            <h2 className="text-lg font-semibold text-foreground pt-2">SMS (Gupshup)</h2>
            <label className="block text-sm text-foreground/80">
              API key {settings?.hasGupshupApiKey ? `(set: ${settings.gupshupApiKeyMasked})` : '(not set)'}
              <input
                type="password"
                autoComplete="off"
                className={inputClass}
                placeholder="Leave blank to keep current"
                value={form.gupshupApiKey}
                onChange={(e) => setForm((f) => ({ ...f, gupshupApiKey: e.target.value }))}
              />
            </label>
            <label className="block text-sm text-foreground/80">
              App name / source
              <input
                className={inputClass}
                value={form.gupshupAppName}
                onChange={(e) => setForm((f) => ({ ...f, gupshupAppName: e.target.value }))}
              />
            </label>
            <div className="flex flex-wrap gap-2 items-end">
              <label className="text-sm text-foreground/80 flex-1 min-w-[12rem]">
                Test SMS to
                <input
                  className={inputClass}
                  value={testSms}
                  onChange={(e) => setTestSms(e.target.value)}
                  placeholder="+91…"
                />
              </label>
              <button
                type="button"
                disabled={busy || !testSms}
                className="touch-manipulation rounded-xl border border-foreground/20 px-3 py-2 text-sm font-semibold disabled:opacity-40"
                onClick={async () => {
                  setBusy(true);
                  try {
                    await platformService.testSms(testSms);
                    notificationService.success('Test SMS queued');
                  } catch (err) {
                    notificationService.error(getApiErrorMessage(err, 'Test SMS failed'));
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Send test
              </button>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="touch-manipulation rounded-xl bg-button text-button-text px-4 py-2.5 text-sm font-semibold disabled:opacity-40"
            >
              Save providers
            </button>
          </form>
        ) : null}

        {tab === 'operations' ? (
          <form onSubmit={saveSettings} className="rounded-2xl border border-foreground/10 bg-contrast p-5 space-y-4">
            <h2 className="text-lg font-semibold text-foreground">DNS / TLS</h2>
            <label className="flex items-center gap-2 text-sm text-foreground/80">
              <input
                type="checkbox"
                checked={form.autoMarkTlsReadyAfterDnsVerify}
                onChange={(e) =>
                  setForm((f) => ({ ...f, autoMarkTlsReadyAfterDnsVerify: e.target.checked }))
                }
              />
              Auto-mark TLS ready after DNS verifies (edge termination)
            </label>
            <label className="block text-sm text-foreground/80">
              TLS webhook secret{' '}
              {settings?.hasTlsWebhookSecret
                ? `(set: ${settings.tlsWebhookSecretMasked})`
                : '(not set)'}
              <input
                type="password"
                className={inputClass}
                placeholder="Leave blank to keep current"
                value={form.tlsWebhookSecret}
                onChange={(e) => setForm((f) => ({ ...f, tlsWebhookSecret: e.target.value }))}
              />
            </label>
            <p className="text-xs text-foreground/50">
              POST /api/platform/domains/tls-webhook with header X-Tls-Webhook-Secret and body{' '}
              {`{ "domainId": "…" }`}
            </p>

            <h2 className="text-lg font-semibold text-foreground pt-2">Audit &amp; impersonation</h2>
            <label className="block text-sm text-foreground/80">
              Keep audit logs (days)
              <input
                type="number"
                min={7}
                max={3650}
                className={inputClass}
                value={form.auditRetentionDays}
                onChange={(e) =>
                  setForm((f) => ({ ...f, auditRetentionDays: Number(e.target.value) || 90 }))
                }
              />
            </label>
            <label className="block text-sm text-foreground/80">
              Impersonation TTL (minutes)
              <input
                type="number"
                min={5}
                max={1440}
                className={inputClass}
                value={form.impersonationTtlMinutes}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    impersonationTtlMinutes: Number(e.target.value) || 60,
                  }))
                }
              />
            </label>

            <label className="block text-sm text-foreground/80">
              Billing grace days (before suspend)
              <input
                type="number"
                min={1}
                max={90}
                className={inputClass}
                value={form.billingGraceDays}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    billingGraceDays: Number(e.target.value) || 7,
                  }))
                }
              />
            </label>

            <label className="flex items-center gap-2 text-sm text-foreground/80">
              <input
                type="checkbox"
                checked={form.billingDunningEmailEnabled}
                onChange={(e) =>
                  setForm((f) => ({ ...f, billingDunningEmailEnabled: e.target.checked }))
                }
              />
              Send dunning email when renewal invoice is created
            </label>

            <label className="block text-sm text-foreground/80">
              Support SLA (hours)
              <input
                type="number"
                min={1}
                max={168}
                className={inputClass}
                value={form.supportSlaHours}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    supportSlaHours: Number(e.target.value) || 24,
                  }))
                }
              />
            </label>

            <label className="block text-sm text-foreground/80">
              Support SLA note
              <input
                className={inputClass}
                value={form.supportSlaNote}
                placeholder="e.g. Business hours IST Mon–Fri"
                onChange={(e) => setForm((f) => ({ ...f, supportSlaNote: e.target.value }))}
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="touch-manipulation rounded-xl bg-button text-button-text px-4 py-2.5 text-sm font-semibold disabled:opacity-40"
            >
              Save operations
            </button>
          </form>
        ) : null}

        {tab === 'storefront' ? (
          <form onSubmit={saveSettings} className="rounded-2xl border border-foreground/10 bg-contrast p-5 space-y-4">
            <h2 className="text-lg font-semibold text-foreground">Storefront status</h2>
            <label className="flex items-center gap-2 text-sm text-foreground/80">
              <input
                type="checkbox"
                checked={form.maintenanceMode}
                onChange={(e) => setForm((f) => ({ ...f, maintenanceMode: e.target.checked }))}
              />
              Maintenance mode (banner on all storefronts)
            </label>
            <label className="block text-sm text-foreground/80">
              Platform banner
              <input
                className={inputClass}
                value={form.platformBanner}
                maxLength={500}
                placeholder="Optional message shown on every storefront"
                onChange={(e) => setForm((f) => ({ ...f, platformBanner: e.target.value }))}
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="touch-manipulation rounded-xl bg-button text-button-text px-4 py-2.5 text-sm font-semibold disabled:opacity-40"
            >
              Save storefront
            </button>
          </form>
        ) : null}

        {tab === 'features' ? (
          <section className="space-y-4">
            <form
              className="rounded-2xl border border-foreground/10 bg-contrast p-5 space-y-3"
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                try {
                  await billingService.upsertFeatureCatalog(featureForm);
                  notificationService.success('Feature saved');
                  setFeatureForm({
                    featureKey: '',
                    label: '',
                    kind: 'boolean',
                    sortOrder: 0,
                    isActive: true,
                  });
                  await load();
                } catch (err) {
                  notificationService.error(getApiErrorMessage(err, 'Feature save failed'));
                } finally {
                  setBusy(false);
                }
              }}
            >
              <h2 className="text-lg font-semibold text-foreground">Feature catalog</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="text-sm text-foreground/80">
                  Key
                  <input
                    required
                    className={inputClass}
                    value={featureForm.featureKey}
                    onChange={(e) => setFeatureForm((f) => ({ ...f, featureKey: e.target.value }))}
                  />
                </label>
                <label className="text-sm text-foreground/80">
                  Label
                  <input
                    required
                    className={inputClass}
                    value={featureForm.label}
                    onChange={(e) => setFeatureForm((f) => ({ ...f, label: e.target.value }))}
                  />
                </label>
                <label className="text-sm text-foreground/80">
                  Kind
                  <select
                    className={inputClass}
                    value={featureForm.kind}
                    onChange={(e) => setFeatureForm((f) => ({ ...f, kind: e.target.value }))}
                  >
                    <option value="boolean">boolean</option>
                    <option value="limit">limit</option>
                  </select>
                </label>
                <label className="text-sm text-foreground/80">
                  Sort
                  <input
                    type="number"
                    className={inputClass}
                    value={featureForm.sortOrder}
                    onChange={(e) =>
                      setFeatureForm((f) => ({ ...f, sortOrder: Number(e.target.value) || 0 }))
                    }
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="touch-manipulation rounded-xl bg-button text-button-text px-4 py-2.5 text-sm font-semibold disabled:opacity-40"
              >
                Save feature
              </button>
            </form>
            <ul className="space-y-2">
              {catalog.map((c) => (
                <li
                  key={c.featureKey}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-foreground/10 bg-contrast px-3 py-2 text-sm"
                >
                  <span>
                    <strong>{c.label}</strong>{' '}
                    <span className="text-foreground/50">
                      ({c.featureKey} · {c.kind}
                      {c.isActive === false ? ' · inactive' : ''})
                    </span>
                  </span>
                  <button
                    type="button"
                    className="text-xs text-red-700"
                    onClick={async () => {
                      if (!confirm(`Delete ${c.featureKey}?`)) return;
                      try {
                        await billingService.deleteFeatureCatalog(c.featureKey);
                        notificationService.success('Deleted');
                        await load();
                      } catch (err) {
                        notificationService.error(getApiErrorMessage(err, 'Delete failed'));
                      }
                    }}
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {tab === 'staff' ? (
          <section className="space-y-4">
            <form
              className="rounded-2xl border border-foreground/10 bg-contrast p-5 space-y-3"
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                try {
                  await platformService.inviteStaff(invite);
                  notificationService.success('Invite sent');
                  setInvite({ email: '', name: '' });
                  await load();
                } catch (err) {
                  notificationService.error(getApiErrorMessage(err, 'Invite failed'));
                } finally {
                  setBusy(false);
                }
              }}
            >
              <h2 className="text-lg font-semibold text-foreground">Platform staff</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="text-sm text-foreground/80">
                  Email
                  <input
                    required
                    type="email"
                    className={inputClass}
                    value={invite.email}
                    onChange={(e) => setInvite((f) => ({ ...f, email: e.target.value }))}
                  />
                </label>
                <label className="text-sm text-foreground/80">
                  Name
                  <input
                    className={inputClass}
                    value={invite.name}
                    onChange={(e) => setInvite((f) => ({ ...f, name: e.target.value }))}
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="touch-manipulation rounded-xl bg-button text-button-text px-4 py-2.5 text-sm font-semibold disabled:opacity-40"
              >
                Invite operator
              </button>
            </form>

            {staff.length === 0 ? (
              <EmptyState
                title="No platform staff"
                description="Invite an operator to manage the control plane."
              />
            ) : (
              <ul className="space-y-2">
                {staff.map((m) => (
                  <li
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-foreground/10 bg-contrast px-4 py-3"
                  >
                    <div>
                      <p className="font-semibold text-foreground">{m.name}</p>
                      <p className="text-sm text-foreground/60">{m.email}</p>
                      <p className="text-xs text-foreground/50">
                        {m.isActive ? 'Active' : 'Deactivated'} · joined{' '}
                        {new Date(m.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    {m.isActive ? (
                      <button
                        type="button"
                        disabled={busy || m.id === user?.id}
                        className="touch-manipulation rounded-lg border border-red-400/40 text-red-700 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                        onClick={async () => {
                          if (!confirm(`Deactivate ${m.email}?`)) return;
                          setBusy(true);
                          try {
                            await platformService.deactivateStaff(m.id);
                            notificationService.success('Deactivated');
                            await load();
                          } catch (err) {
                            notificationService.error(getApiErrorMessage(err, 'Deactivate failed'));
                          } finally {
                            setBusy(false);
                          }
                        }}
                      >
                        Deactivate
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        className="touch-manipulation rounded-lg border border-foreground/20 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                        onClick={async () => {
                          setBusy(true);
                          try {
                            await platformService.reactivateStaff(m.id);
                            notificationService.success('Reactivated');
                            await load();
                          } catch (err) {
                            notificationService.error(getApiErrorMessage(err, 'Reactivate failed'));
                          } finally {
                            setBusy(false);
                          }
                        }}
                      >
                        Reactivate
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}
      </div>
    </PlatformShell>
  );
}
