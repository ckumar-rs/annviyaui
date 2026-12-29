import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { PlatformShell } from '@/components/admin/PlatformShell';
import { SEO } from '@/components/SEO';
import { PlatformPageSkeleton } from '@/components/skeletons/AppSkeletons';
import { notificationService } from '@/services/notificationService';
import { getApiErrorMessage } from '@/lib/apiError';
import {
  socialAuthService,
  type SocialAuthConfig,
} from '@/services/socialAuthService';
import { platformService, type PlatformTenant } from '@/services/platformService';

const emptyForm = {
  scope: 'platform' as 'platform' | 'tenant',
  tenantId: '',
  provider: 'google' as 'google' | 'apple',
  clientId: '',
  clientSecret: '',
  teamId: '',
  keyId: '',
  privateKey: '',
  isActive: true,
};

export default function PlatformSocialAuthPage() {
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [configs, setConfigs] = useState<SocialAuthConfig[]>([]);
  const [tenants, setTenants] = useState<PlatformTenant[]>([]);
  const [form, setForm] = useState(emptyForm);

  const tenantLabel = useCallback(
    (tenantId?: string | null) => {
      if (!tenantId) return '';
      const t = tenants.find((x) => x.id === tenantId);
      if (!t) return tenantId;
      return (t.storeName || t.name || t.slug) + (t.primaryHostname ? ` · ${t.primaryHostname}` : '');
    },
    [tenants]
  );

  const load = useCallback(async () => {
    try {
      const [rows, tenantRows] = await Promise.all([
        socialAuthService.listPlatform(),
        platformService.listTenants(),
      ]);
      setConfigs(rows);
      setTenants(tenantRows);
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Failed to load social auth configs'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const sortedConfigs = useMemo(
    () =>
      [...configs].sort((a, b) => {
        if (a.scope !== b.scope) return a.scope === 'platform' ? -1 : 1;
        return a.provider.localeCompare(b.provider);
      }),
    [configs]
  );

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.clientId.trim()) {
      notificationService.error('Client ID is required');
      return;
    }
    if (form.scope === 'tenant' && !form.tenantId) {
      notificationService.error('Select a tenant for tenant-scoped social auth');
      return;
    }
    setBusy(true);
    try {
      await socialAuthService.upsertPlatform({
        scope: form.scope,
        tenantId: form.scope === 'tenant' ? form.tenantId : undefined,
        provider: form.provider,
        clientId: form.clientId.trim(),
        clientSecret: form.clientSecret.trim() || undefined,
        teamId: form.teamId.trim() || undefined,
        keyId: form.keyId.trim() || undefined,
        privateKey: form.privateKey.trim() || undefined,
        isActive: form.isActive,
      });
      notificationService.success(
        form.scope === 'tenant'
          ? `${form.provider} saved for ${tenantLabel(form.tenantId) || 'tenant'} (secrets write-only)`
          : `${form.provider} platform config saved`
      );
      setForm((f) => ({
        ...emptyForm,
        provider: f.provider,
        scope: f.scope,
        tenantId: f.scope === 'tenant' ? f.tenantId : '',
      }));
      await load();
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Save failed'));
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'mt-1 w-full rounded-xl border border-foreground/20 bg-contrast text-foreground px-3 py-2';

  return (
    <PlatformShell>
      <SEO title="Social Auth · Platform" noindex />
      <div className="page-shell py-8 max-w-3xl mx-auto px-4 overflow-x-hidden">
        <h1 className="text-3xl font-bold text-foreground mt-2 mb-2">Social Auth</h1>
        <p className="text-foreground/70 mb-8">
          Platform-default Google/Apple Client IDs, plus optional per-tenant overrides — same dual-scope
          model as payment gateways. Stores still enable providers under Admin → Settings when entitled.
        </p>

        {loading ? (
          <div className="flex justify-center py-16">
            <PlatformPageSkeleton variant="form" />
          </div>
        ) : (
          <div className="space-y-6">
            <ol className="rounded-2xl border border-foreground/10 bg-contrast p-5 space-y-2 text-sm text-foreground/70 list-decimal list-inside">
              <li>
                <span className="font-semibold text-foreground">Platform default</span> — shared Client
                IDs for stores without their own keys.
              </li>
              <li>
                <span className="font-semibold text-foreground">Tenant override</span> — attach keys to
                one store; storefront resolution uses tenant first, then platform.
              </li>
              <li>
                Store owners toggle enablement under Settings; buttons appear only when plan entitlements
                allow it.
              </li>
            </ol>

            <form onSubmit={onSubmit} className="rounded-2xl border border-foreground/10 bg-contrast p-5 space-y-3">
              <h2 className="text-lg font-semibold text-foreground">Configure social provider</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block text-sm text-foreground/80">
                  Provider
                  <select
                    className={inputClass}
                    value={form.provider}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, provider: e.target.value as 'google' | 'apple' }))
                    }
                  >
                    <option value="google">Google</option>
                    <option value="apple">Apple</option>
                  </select>
                </label>
                <label className="block text-sm text-foreground/80">
                  Scope
                  <select
                    className={inputClass}
                    value={form.scope}
                    onChange={(e) => {
                      const scope = e.target.value as 'platform' | 'tenant';
                      setForm((f) => ({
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
                {form.scope === 'tenant' ? (
                  <label className="block text-sm text-foreground/80 sm:col-span-2">
                    Tenant / store
                    <select
                      required
                      className={inputClass}
                      value={form.tenantId}
                      onChange={(e) => setForm((f) => ({ ...f, tenantId: e.target.value }))}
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
              </div>

              <label className="block text-sm text-foreground/80">
                Client ID {form.provider === 'apple' ? '(Services ID)' : ''}
                <input
                  className={inputClass}
                  value={form.clientId}
                  onChange={(e) => setForm((f) => ({ ...f, clientId: e.target.value }))}
                  placeholder={form.provider === 'apple' ? 'com.example.web' : '….apps.googleusercontent.com'}
                  autoComplete="off"
                />
              </label>
              {form.provider === 'google' ? (
                <label className="block text-sm text-foreground/80">
                  Client secret (optional for ID-token verify; leave blank to keep existing)
                  <input
                    type="password"
                    className={inputClass}
                    value={form.clientSecret}
                    onChange={(e) => setForm((f) => ({ ...f, clientSecret: e.target.value }))}
                    autoComplete="new-password"
                  />
                </label>
              ) : (
                <>
                  <label className="block text-sm text-foreground/80">
                    Team ID
                    <input
                      className={inputClass}
                      value={form.teamId}
                      onChange={(e) => setForm((f) => ({ ...f, teamId: e.target.value }))}
                      autoComplete="off"
                    />
                  </label>
                  <label className="block text-sm text-foreground/80">
                    Key ID
                    <input
                      className={inputClass}
                      value={form.keyId}
                      onChange={(e) => setForm((f) => ({ ...f, keyId: e.target.value }))}
                      autoComplete="off"
                    />
                  </label>
                  <label className="block text-sm text-foreground/80">
                    Private key (.p8 contents)
                    <textarea
                      className={`${inputClass} min-h-[100px] font-mono text-xs`}
                      value={form.privateKey}
                      onChange={(e) => setForm((f) => ({ ...f, privateKey: e.target.value }))}
                      placeholder="-----BEGIN PRIVATE KEY-----"
                    />
                  </label>
                </>
              )}
              <label className="flex items-center gap-2 text-sm text-foreground/80">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                />
                Active
              </label>
              <button
                type="submit"
                disabled={busy || (form.scope === 'tenant' && !form.tenantId)}
                className="touch-manipulation rounded-xl bg-button text-button-text px-4 py-2.5 text-sm font-semibold disabled:opacity-40"
              >
                {busy ? 'Saving…' : 'Save social auth'}
              </button>
            </form>

            <ul className="space-y-3">
              {sortedConfigs.map((c) => (
                <li
                  key={c.id}
                  className="rounded-2xl border border-foreground/10 bg-contrast p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold capitalize text-foreground">{c.provider}</p>
                    <p className="text-xs text-foreground/60 break-all">{c.clientId}</p>
                    <p className="text-xs text-foreground/50">
                      {c.scope === 'tenant'
                        ? `tenant · ${tenantLabel(c.tenantId) || c.tenantId || '—'}`
                        : 'platform'}
                      {' · '}
                      {c.isActive ? 'active' : 'inactive'}
                      {c.hasCredentials ? ' · secrets set' : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="touch-manipulation shrink-0 rounded-lg border border-red-400/40 px-3 py-2 text-sm font-semibold text-red-700"
                    onClick={async () => {
                      if (!window.confirm(`Delete ${c.provider} ${c.scope} social auth config?`)) return;
                      try {
                        await socialAuthService.deletePlatform(c.id);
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
              {sortedConfigs.length === 0 ? (
                <p className="text-foreground/60 text-sm">No social auth configs yet.</p>
              ) : null}
            </ul>

            <p className="text-xs text-foreground/50">
              Plan keys: <code className="text-foreground/70">social_login_google</code> (Growth+),{' '}
              <code className="text-foreground/70">social_login_apple</code> (Pro or apple-signin add-on).
            </p>
          </div>
        )}
      </div>
    </PlatformShell>
  );
}
