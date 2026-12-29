import { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { PlatformShell } from '@/components/admin/PlatformShell';
import { SEO } from '@/components/SEO';
import { PlatformPageSkeleton } from '@/components/skeletons/AppSkeletons';
import { EmptyState } from '@/components/platform/EmptyState';
import {
  MoreItem,
  MoreMenu,
  PlatformBtn,
  PlatformPage,
  PlatformPageHeader,
  SectionLabel,
  StatusPill,
} from '@/components/platform/ui';
import { ExternalLink } from '@/components/platform/icons';
import { useAuth } from '@/context/AuthContext';
import { canManagePlatform } from '@/lib/storeAccess';
import { getApiErrorMessage } from '@/lib/apiError';
import {
  entitlementLabel,
  formatEntitlementValue,
  humanizeFeatureKey,
  isEntitlementOverLimit,
  sortEntitlements,
} from '@/lib/entitlements';
import { setImpersonation } from '@/lib/tenantAdminSession';
import { setAuthSurface } from '@/lib/authSurface';
import { notificationService } from '@/services/notificationService';
import {
  PlatformTenant,
  PlatformTenantNote,
  PlatformTenantTimelineEvent,
  platformService,
} from '@/services/platformService';
import { BillingSummary, PlatformPlan, billingService } from '@/services/billingService';
import {
  adminInputClassName,
  adminLabelClassName,
  adminTextareaClassName,
} from '@/lib/adminFormStyles';

export default function PlatformTenantDetailPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const tenantId = typeof router.query.id === 'string' ? router.query.id : '';

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [tenant, setTenant] = useState<PlatformTenant | null>(null);
  const [billing, setBilling] = useState<BillingSummary | null>(null);
  const [plans, setPlans] = useState<PlatformPlan[]>([]);
  const [notes, setNotes] = useState<PlatformTenantNote[]>([]);
  const [noteDraft, setNoteDraft] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteBody, setEditingNoteBody] = useState('');
  const [editForm, setEditForm] = useState({ businessName: '', storeName: '' });
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<PlatformTenantTimelineEvent[]>([]);

  const load = useCallback(async () => {
    if (!tenantId) return;
    const [tenants, billingData, notesData, planList, timelineData] = await Promise.all([
      platformService.listTenants(),
      billingService.getTenantBilling(tenantId),
      platformService.listTenantNotes(tenantId).catch(() => [] as PlatformTenantNote[]),
      billingService.listPlans(),
      platformService
        .getTenantTimeline(tenantId)
        .catch(() => [] as PlatformTenantTimelineEvent[]),
    ]);
    const found = tenants.find((t) => t.id === tenantId) ?? null;
    if (!found) {
      setTenant(null);
      return;
    }
    setTenant(found);
    setBilling(billingData);
    setNotes(notesData);
    setPlans(planList);
    setTimeline(timelineData);
    setEditForm({
      businessName: found.name || '',
      storeName: found.storeName || '',
    });
  }, [tenantId]);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !canManagePlatform(user)) {
      router.replace(isAuthenticated ? '/' : '/platform/login');
      return;
    }
    if (!tenantId) return;
    setLoading(true);
    load()
      .catch((err) => notificationService.error(getApiErrorMessage(err, 'Failed to load tenant')))
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated, user, router, tenantId, load]);

  const setStatus = async (status: string) => {
    if (!tenant) return;
    setBusy('status');
    try {
      await platformService.setTenantStatus(tenant.id, status);
      notificationService.success(`Tenant marked ${status}`);
      await load();
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Update failed'));
    } finally {
      setBusy(null);
    }
  };

  const saveTenant = async (e: FormEvent) => {
    e.preventDefault();
    if (!tenant || !editForm.businessName.trim()) return;
    setBusy('edit');
    try {
      const updated = await platformService.updateTenant(tenant.id, {
        businessName: editForm.businessName.trim(),
        storeName: editForm.storeName.trim() || undefined,
      });
      setTenant(updated);
      setEditForm({
        businessName: updated.name || '',
        storeName: updated.storeName || '',
      });
      notificationService.success('Tenant updated');
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Tenant update failed'));
    } finally {
      setBusy(null);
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

  if (!tenant) {
    return (
      <PlatformShell>
        <PlatformPage>
          <EmptyState title="Tenant not found" description="It may have been removed." />
          <Link
            href="/platform/tenants"
            className="mt-4 inline-block touch-manipulation text-sm font-semibold underline"
          >
            Back to tenants
          </Link>
        </PlatformPage>
      </PlatformShell>
    );
  }

  return (
    <PlatformShell>
      <SEO title={`${tenant.storeName || tenant.name} · Tenant`} noindex />
      <PlatformPage>
        <PlatformPageHeader
          breadcrumb={
            <Link
              href="/platform/tenants"
              className="text-xs font-semibold text-foreground/50 hover:text-foreground touch-manipulation"
            >
              ← Tenants
            </Link>
          }
          title={tenant.storeName || tenant.name}
          description={`${tenant.name} · ${tenant.slug}${
            tenant.primaryHostname ? ` · ${tenant.primaryHostname}` : ''
          } · Onboarding ${tenant.onboardingStep || '—'}`}
          actions={
            <>
              <StatusPill status={tenant.status} />
              <PlatformBtn
                variant="primary"
                disabled={busy !== null}
                onClick={async () => {
                  setBusy('impersonate');
                  try {
                    const session = await platformService.startImpersonation(tenant.id);
                    setAuthSurface('platform');
                    setImpersonation(session.tenantId, session.tenantName, session.expiresAt);
                    router.push('/admin');
                  } catch (err) {
                    notificationService.error(getApiErrorMessage(err, 'Impersonation failed'));
                  } finally {
                    setBusy(null);
                  }
                }}
              >
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
                Open store
              </PlatformBtn>
              <MoreMenu label="Status">
                <MoreItem
                  disabled={busy !== null || tenant.status === 'Active'}
                  onClick={() => void setStatus('Active')}
                >
                  Activate
                </MoreItem>
                <MoreItem
                  danger
                  disabled={busy !== null || tenant.status === 'Suspended'}
                  onClick={() => void setStatus('Suspended')}
                >
                  Suspend
                </MoreItem>
                <MoreItem
                  disabled={busy !== null || tenant.status === 'Archived'}
                  onClick={() => {
                    if (
                      !window.confirm(
                        `Archive ${tenant.storeName || tenant.name}? Domains will be suspended.`
                      )
                    ) {
                      return;
                    }
                    void setStatus('Archived');
                  }}
                >
                  Archive
                </MoreItem>
              </MoreMenu>
            </>
          }
        />

        {inviteLink ? (
          <div className="rounded-xl border border-foreground/10 bg-contrast px-4 py-3 text-sm break-all">
            <p className="text-xs text-foreground/50 mb-1">Invite / onboarding link</p>
            <a href={inviteLink} className="text-button font-medium underline" target="_blank" rel="noreferrer">
              {inviteLink}
            </a>
          </div>
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="rounded-lg border border-foreground/10 bg-contrast p-4 space-y-3">
            <h2 className="text-lg font-semibold text-foreground">Edit tenant</h2>
            <p className="text-xs text-foreground/50">
              Slug <span className="font-mono">{tenant.slug}</span> is locked (domains).
            </p>
            <form className="flex flex-col gap-4" onSubmit={saveTenant}>
              <label className={adminLabelClassName}>
                Business name
                <input
                  required
                  className={adminInputClassName}
                  value={editForm.businessName}
                  onChange={(e) => setEditForm((f) => ({ ...f, businessName: e.target.value }))}
                />
              </label>
              <label className={adminLabelClassName}>
                Store name
                <input
                  className={adminInputClassName}
                  value={editForm.storeName}
                  onChange={(e) => setEditForm((f) => ({ ...f, storeName: e.target.value }))}
                />
              </label>
              <button
                type="submit"
                disabled={busy === 'edit'}
                className="touch-manipulation rounded-xl bg-button text-button-text px-4 py-2 text-sm font-semibold disabled:opacity-40"
              >
                Save changes
              </button>
            </form>
            <button
              type="button"
              disabled={busy !== null}
              className="touch-manipulation rounded-lg border border-foreground/20 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
              onClick={async () => {
                setBusy('invite');
                try {
                  const r = await platformService.resendOwnerInvite(tenant.id);
                  setInviteLink(r.onboardingUrl || r.inviteLink);
                  notificationService.success(
                    r.emailSent
                      ? `Invite resent to ${r.ownerEmail}`
                      : `Invite ready for ${r.ownerEmail}`
                  );
                } catch (err) {
                  notificationService.error(getApiErrorMessage(err, 'Resend invite failed'));
                } finally {
                  setBusy(null);
                }
              }}
            >
              Resend owner invite
            </button>
          </section>

          <section className="rounded-lg border border-foreground/10 bg-contrast p-4 space-y-3">
            <h2 className="text-lg font-semibold text-foreground">Subscription</h2>
            {billing ? (
              <>
                <p className="text-sm text-foreground/70">
                  {billing.subscription.planName} · {billing.subscription.status} ·{' '}
                  {billing.subscription.billingInterval}
                </p>
                <ul className="text-sm text-foreground/80 space-y-1.5">
                  {sortEntitlements(billing.subscription.entitlements ?? []).map((e) => (
                    <li
                      key={e.featureKey}
                      className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 min-w-0"
                    >
                      <span className="min-w-0 break-words">{entitlementLabel(e)}</span>
                      <span
                        className={`shrink-0 tabular-nums text-xs font-medium ${
                          isEntitlementOverLimit(e)
                            ? 'text-red-700'
                            : e.isEnabled
                              ? 'text-foreground/70'
                              : 'text-foreground/45'
                        }`}
                      >
                        {formatEntitlementValue(e)}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <div className="space-y-2" role="status" aria-busy="true" aria-live="polite">
                <span className="sr-only">Loading entitlements</span>
                <div className="h-4 w-full shimmer rounded" />
                <div className="h-4 w-2/3 shimmer rounded" />
              </div>
            )}
            <label className={adminLabelClassName}>
              Assign plan
              <select
                className={adminInputClassName}
                defaultValue=""
                disabled={busy !== null}
                onChange={async (e) => {
                  if (!e.target.value) return;
                  setBusy('plan');
                  try {
                    await billingService.assignTenantPlan(tenant.id, e.target.value);
                    notificationService.success('Plan assigned');
                    await load();
                  } catch (err) {
                    notificationService.error(getApiErrorMessage(err, 'Plan assign failed'));
                  } finally {
                    setBusy(null);
                    e.target.value = '';
                  }
                }}
              >
                <option value="">Select plan…</option>
                {plans
                  .filter((p) => p.isActive)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </label>
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-1">Add-ons</h3>
              {billing?.subscription.activeAddOns?.length ? (
                <ul className="text-sm text-foreground/70 space-y-1">
                  {billing.subscription.activeAddOns.map((a) => (
                    <li key={a.id}>
                      {a.name}
                      {a.featureKey ? ` · unlocks ${humanizeFeatureKey(a.featureKey)}` : ''}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-foreground/50">No active add-ons.</p>
              )}
            </div>
            <p className="text-sm text-foreground/70">
              Gateway: {billing?.activeProviderId || '—'}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Link
                href={`/platform/support?tenantId=${tenant.id}`}
                className="touch-manipulation rounded-lg border border-foreground/20 px-3 py-1.5 text-xs font-semibold"
              >
                Support tickets
              </Link>
              <Link
                href="/platform/domains"
                className="touch-manipulation rounded-lg border border-foreground/20 px-3 py-1.5 text-xs font-semibold"
              >
                Domains
              </Link>
              <Link
                href={`/platform/invoices?tenantId=${tenant.id}`}
                className="touch-manipulation rounded-lg border border-foreground/20 px-3 py-1.5 text-xs font-semibold"
              >
                Invoices
              </Link>
            </div>
          </section>
        </div>

        <section className="rounded-lg border border-foreground/10 bg-contrast p-4 space-y-3">
          <h2 className="text-lg font-semibold text-foreground">Invoices</h2>
          {!billing ? (
            <div className="space-y-2" role="status" aria-busy="true" aria-live="polite">
              <span className="sr-only">Loading invoices</span>
              <div className="h-4 w-full shimmer rounded" />
              <div className="h-4 w-3/4 shimmer rounded" />
            </div>
          ) : billing.invoices.length === 0 ? (
            <EmptyState title="No invoices" description="Checkout events for this tenant show up here." />
          ) : (
            <ul className="space-y-2">
              {billing.invoices.map((inv) => (
                <li
                  key={inv.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-foreground/10 px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium">
                      {inv.invoiceType} · {inv.currency} {inv.amount}
                    </p>
                    <p className="text-xs text-foreground/50">
                      {inv.status} · {new Date(inv.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  {inv.status !== 'Paid' ? (
                    <button
                      type="button"
                      className="touch-manipulation rounded-lg bg-button text-button-text px-2 py-1 text-xs font-semibold"
                      onClick={async () => {
                        try {
                          await billingService.markInvoicePaid(inv.id);
                          notificationService.success('Marked paid');
                          await load();
                        } catch (err) {
                          notificationService.error(getApiErrorMessage(err, 'Mark paid failed'));
                        }
                      }}
                    >
                      Mark paid
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-lg border border-foreground/10 bg-contrast p-4 space-y-3">
          <h2 className="text-lg font-semibold text-foreground">Internal notes</h2>
          <form
            className="space-y-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!noteDraft.trim()) return;
              setBusy('note');
              try {
                const note = await platformService.addTenantNote(tenant.id, noteDraft.trim());
                setNotes((prev) => [note, ...prev]);
                setNoteDraft('');
                notificationService.success('Note saved');
              } catch (err) {
                notificationService.error(getApiErrorMessage(err, 'Could not save note'));
              } finally {
                setBusy(null);
              }
            }}
          >
            <textarea
              className={adminTextareaClassName}
              rows={3}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Ops note (not visible to merchant)"
            />
            <button
              type="submit"
              disabled={busy === 'note' || !noteDraft.trim()}
              className="touch-manipulation rounded-xl bg-button text-button-text px-3 py-2 text-xs font-semibold disabled:opacity-40"
            >
              Add note
            </button>
          </form>
          {notes.length === 0 ? (
            <p className="text-sm text-foreground/50">No notes yet.</p>
          ) : (
            <ul className="space-y-2">
              {notes.map((n) => (
                <li key={n.id} className="rounded-xl border border-foreground/10 px-3 py-2 text-sm">
                  {editingNoteId === n.id ? (
                    <div className="space-y-2">
                      <textarea
                        className="w-full rounded-lg border border-foreground/20 bg-primary px-2 py-1.5 text-sm text-foreground"
                        rows={3}
                        value={editingNoteBody}
                        onChange={(e) => setEditingNoteBody(e.target.value)}
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busy === `note-${n.id}` || !editingNoteBody.trim()}
                          className="touch-manipulation rounded-lg bg-button text-button-text px-2 py-1 text-xs font-semibold disabled:opacity-40"
                          onClick={async () => {
                            setBusy(`note-${n.id}`);
                            try {
                              const updated = await platformService.updateTenantNote(
                                tenant.id,
                                n.id,
                                editingNoteBody.trim()
                              );
                              setNotes((prev) => prev.map((x) => (x.id === n.id ? updated : x)));
                              setEditingNoteId(null);
                              setEditingNoteBody('');
                              notificationService.success('Note updated');
                            } catch (err) {
                              notificationService.error(
                                getApiErrorMessage(err, 'Could not update note')
                              );
                            } finally {
                              setBusy(null);
                            }
                          }}
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          className="touch-manipulation rounded-lg border border-foreground/20 px-2 py-1 text-xs font-semibold"
                          onClick={() => {
                            setEditingNoteId(null);
                            setEditingNoteBody('');
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="text-foreground whitespace-pre-wrap break-words">{n.body}</p>
                      <p className="mt-1 text-xs text-foreground/50">
                        {n.authorEmail || 'ops'} · {new Date(n.createdAt).toLocaleString()}
                        {n.updatedAt ? ' · edited' : ''}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        <button
                          type="button"
                          className="touch-manipulation text-xs font-semibold text-foreground/70 underline"
                          onClick={() => {
                            setEditingNoteId(n.id);
                            setEditingNoteBody(n.body);
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="touch-manipulation text-xs font-semibold text-red-700 underline"
                          onClick={async () => {
                            if (!window.confirm('Delete this note?')) return;
                            setBusy(`note-del-${n.id}`);
                            try {
                              await platformService.deleteTenantNote(tenant.id, n.id);
                              setNotes((prev) => prev.filter((x) => x.id !== n.id));
                              notificationService.success('Note deleted');
                            } catch (err) {
                              notificationService.error(
                                getApiErrorMessage(err, 'Could not delete note')
                              );
                            } finally {
                              setBusy(null);
                            }
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-lg border border-foreground/10 bg-contrast p-4">
          <SectionLabel>Stats</SectionLabel>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm min-w-0">
            <div>
              <p className="text-xs text-foreground/50">30d GMV</p>
              <p className="font-semibold tabular-nums">₹{(tenant.gmv30d ?? 0).toLocaleString()}</p>
            </div>
            <div>
              <p className="text-xs text-foreground/50">Orders</p>
              <p className="font-semibold tabular-nums">{tenant.orderCount ?? 0}</p>
            </div>
            <div>
              <p className="text-xs text-foreground/50">Open tickets</p>
              <p className="font-semibold tabular-nums">{tenant.openTicketCount ?? 0}</p>
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-foreground/10 bg-contrast p-4 space-y-3">
          <h2 className="text-lg font-semibold text-foreground">Activity timeline</h2>
          {timeline.length === 0 ? (
            <p className="text-sm text-foreground/50">No recent activity yet.</p>
          ) : (
            <ul className="space-y-2 max-h-96 overflow-y-auto">
              {timeline.map((ev, idx) => (
                <li
                  key={`${ev.kind}-${ev.at}-${idx}`}
                  className="rounded-xl border border-foreground/10 px-3 py-2 text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2 mb-0.5">
                    <span className="text-[10px] uppercase tracking-wide font-semibold text-foreground/50">
                      {ev.kind}
                    </span>
                    <span className="text-xs text-foreground/45">
                      {new Date(ev.at).toLocaleString()}
                    </span>
                  </div>
                  <p className="font-medium text-foreground break-words">{ev.title}</p>
                  {ev.detail ? (
                    <p className="text-xs text-foreground/60 break-words mt-0.5">{ev.detail}</p>
                  ) : null}
                  {ev.actorEmail ? (
                    <p className="text-[11px] text-foreground/45 mt-0.5">{ev.actorEmail}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      </PlatformPage>
    </PlatformShell>
  );
}
