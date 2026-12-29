import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { PlatformShell } from '@/components/admin/PlatformShell';
import { EmptyState } from '@/components/platform/EmptyState';
import { SEO } from '@/components/SEO';
import { PlatformPageSkeleton } from '@/components/skeletons/AppSkeletons';
import { useAuth } from '@/context/AuthContext';
import { canManagePlatform } from '@/lib/storeAccess';
import { getApiErrorMessage } from '@/lib/apiError';
import { notificationService } from '@/services/notificationService';
import { PlatformCollectionsRow, PlatformInvoice, billingService } from '@/services/billingService';
import { PlatformTenant, platformService } from '@/services/platformService';
import { AdminDataList, AdminMobileCard } from '@/components/admin/AdminDataList';
import {
  adminGridScrollClassName,
  adminGridWrapperClassName,
  adminSelectClassName,
  adminSelectOptionProps,
} from '@/lib/adminFormStyles';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Badge } from '@astryxdesign/core/Badge';

export default function PlatformInvoicesPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [invoices, setInvoices] = useState<PlatformInvoice[]>([]);
  const [collections, setCollections] = useState<PlatformCollectionsRow[]>([]);
  const [tenants, setTenants] = useState<PlatformTenant[]>([]);
  const [status, setStatus] = useState('');
  const [tenantId, setTenantId] = useState('');
  const [selected, setSelected] = useState<Record<string, boolean>>({});

  const load = async () => {
    const [inv, t, col] = await Promise.all([
      billingService.listInvoices({
        status: status || undefined,
        tenantId: tenantId || undefined,
        take: 200,
      }),
      platformService.listTenants(),
      billingService.listCollections(100).catch(() => [] as PlatformCollectionsRow[]),
    ]);
    setInvoices(inv);
    setTenants(t);
    setCollections(col);
  };

  useEffect(() => {
    if (!router.isReady) return;
    if (typeof router.query.tenantId === 'string') setTenantId(router.query.tenantId);
    if (typeof router.query.status === 'string') setStatus(router.query.status);
  }, [router.isReady, router.query.tenantId, router.query.status]);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !canManagePlatform(user)) {
      router.replace(isAuthenticated ? '/' : '/platform/login');
      return;
    }
    load()
      .catch((err) => notificationService.error(getApiErrorMessage(err, 'Failed to load invoices')))
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated, user, router, status, tenantId]);

  const unpaid = useMemo(
    () => invoices.filter((i) => !['Paid', 'paid', 'Cancelled', 'Refunded'].includes(i.status)),
    [invoices]
  );

  const selectedIds = useMemo(
    () => Object.entries(selected).filter(([, v]) => v).map(([id]) => id),
    [selected]
  );

  const remindableSelected = useMemo(
    () =>
      selectedIds.filter((id) => {
        const inv = invoices.find((i) => i.id === id);
        return inv && !['Paid', 'Cancelled', 'Refunded'].includes(inv.status);
      }),
    [selectedIds, invoices]
  );

  if (authLoading || loading) {
    return (
      <PlatformShell>
        <div className="flex justify-center py-24">
          <PlatformPageSkeleton />
        </div>
      </PlatformShell>
    );
  }

  return (
    <PlatformShell>
      <SEO title="Platform invoices" noindex />
      <div className="page-shell py-8 max-w-6xl mx-auto px-4 overflow-x-hidden">
        <header className="mb-6">
          <VStack gap={2} className="min-w-0">
            <Heading level={1}>Invoices</Heading>
            <HStack gap={2} wrap="wrap" className="items-center">
              <Text type="supporting" as="p" display="block">
                Cross-tenant billing ledger. {unpaid.length} unpaid of {invoices.length} shown.
              </Text>
              {unpaid.length > 0 ? (
                <Badge label={`${unpaid.length} unpaid`} variant="warning" />
              ) : null}
              {collections.length > 0 ? (
                <Badge label={`${collections.length} in collections`} variant="orange" />
              ) : null}
            </HStack>
          </VStack>
        </header>

        {collections.length > 0 ? (
          <section className="mb-8">
            <h2 className="text-lg font-semibold text-foreground mb-3">Collections queue</h2>
            <div className={`${adminGridWrapperClassName} border-amber-400/30`}>
              <div className={adminGridScrollClassName}>
              <table className="min-w-full text-sm text-left">
                <thead className="bg-amber-500/10 text-foreground/60">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Tenant</th>
                    <th className="px-4 py-3 font-semibold">Type</th>
                    <th className="px-4 py-3 font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Sub status</th>
                    <th className="px-4 py-3 font-semibold">Since</th>
                    <th className="px-4 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {collections.map((c) => (
                    <tr key={c.invoiceId} className="border-t border-foreground/10">
                      <td className="px-4 py-3 break-words">
                        {c.storeName || c.tenantName}
                        <div className="text-xs text-foreground/50">{c.tenantStatus}</div>
                      </td>
                      <td className="px-4 py-3">{c.invoiceType}</td>
                      <td className="px-4 py-3 tabular-nums">
                        {c.currency} {c.amount.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-foreground/70">{c.subscriptionStatus || '—'}</td>
                      <td className="px-4 py-3 text-foreground/70">
                        {new Date(c.invoiceCreatedAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={busyId === c.invoiceId}
                          className="touch-manipulation rounded-lg bg-button text-button-text px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                          onClick={async () => {
                            setBusyId(c.invoiceId);
                            try {
                              await billingService.markInvoicePaid(c.invoiceId);
                              notificationService.success('Marked paid');
                              await load();
                            } catch (err) {
                              notificationService.error(getApiErrorMessage(err, 'Mark paid failed'));
                            } finally {
                              setBusyId(null);
                            }
                          }}
                        >
                          Mark paid
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          </section>
        ) : null}

        <HStack gap={2} wrap="wrap" className="mb-6 items-end min-w-0">
          <Button
            label="Collections (Pending)"
            variant="secondary"
            onClick={() => {
              setStatus('Pending');
              load().catch(() => undefined);
            }}
          />
          <Button
            label="Invoice pending GMV fees"
            variant="secondary"
            isDisabled={busyId !== null}
            onClick={async () => {
              setBusyId('fees');
              try {
                const r = await billingService.invoicePendingFees();
                notificationService.success(`Created ${r.invoicesCreated} fee invoice(s)`);
                await load();
              } catch (err) {
                notificationService.error(getApiErrorMessage(err, 'Fee invoice batch failed'));
              } finally {
                setBusyId(null);
              }
            }}
          />
          <select
            className={`${adminSelectClassName} w-auto min-w-[10rem]`}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="" {...adminSelectOptionProps}>All statuses</option>
            <option value="Pending" {...adminSelectOptionProps}>Pending</option>
            <option value="Paid" {...adminSelectOptionProps}>Paid</option>
            <option value="Failed" {...adminSelectOptionProps}>Failed</option>
          </select>
          <select
            className={`${adminSelectClassName} min-w-[12rem]`}
            value={tenantId}
            onChange={(e) => setTenantId(e.target.value)}
          >
            <option value="" {...adminSelectOptionProps}>All tenants</option>
            {tenants.map((t) => (
              <option key={t.id} value={t.id} {...adminSelectOptionProps}>
                {t.storeName || t.name}
              </option>
            ))}
          </select>
          <Button
            label={`Remind selected (${remindableSelected.length})`}
            variant="primary"
            isDisabled={busyId !== null || remindableSelected.length === 0}
            onClick={async () => {
              if (!confirm(`Send payment reminders for ${remindableSelected.length} invoice(s)?`)) {
                return;
              }
              setBusyId('bulk-remind');
              try {
                const r = await billingService.remindInvoicesBulk(remindableSelected);
                notificationService.success(
                  `Reminders sent ${r.sent}${r.failed ? ` · ${r.failed} failed` : ''}`
                );
                setSelected({});
              } catch (err) {
                notificationService.error(getApiErrorMessage(err, 'Bulk remind failed'));
              } finally {
                setBusyId(null);
              }
            }}
          />
        </HStack>

        {invoices.length === 0 ? (
          <EmptyState
            title="No invoices"
            description="Invoices appear when tenants check out plans, add-ons, or concierge packages."
          />
        ) : (
          <AdminDataList
            mobile={invoices.map((inv) => {
              const canRemind =
                inv.status !== 'Paid' && inv.status !== 'Cancelled' && inv.status !== 'Refunded';
              return (
                <AdminMobileCard key={inv.id}>
                  <div className="flex items-start gap-3 min-w-0">
                    <input
                      type="checkbox"
                      className="mt-1 shrink-0"
                      aria-label={`Select invoice ${inv.id}`}
                      checked={Boolean(selected[inv.id])}
                      disabled={!canRemind}
                      onChange={(e) =>
                        setSelected((s) => ({ ...s, [inv.id]: e.target.checked }))
                      }
                    />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                        <p className="font-semibold text-foreground break-words">
                          {inv.tenantName || inv.tenantId.slice(0, 8)}
                        </p>
                        <p className="shrink-0 tabular-nums font-medium">
                          {inv.currency} {inv.amount.toLocaleString()}
                        </p>
                      </div>
                      <p className="text-xs text-foreground/55">
                        {inv.invoiceType} · {inv.status} ·{' '}
                        {new Date(inv.createdAt).toLocaleDateString()}
                      </p>
                      {inv.referenceId ? (
                        <p className="text-xs text-foreground/45 break-all">{inv.referenceId}</p>
                      ) : null}
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className="touch-manipulation rounded-lg border border-foreground/20 px-2 py-1.5 text-xs font-semibold"
                          onClick={async () => {
                            try {
                              const detail = await billingService.getInvoiceDetail(inv.id);
                              const w = window.open('', '_blank');
                              if (w) {
                                w.document.write(detail.html);
                                w.document.close();
                              }
                            } catch (err) {
                              notificationService.error(getApiErrorMessage(err, 'Open invoice failed'));
                            }
                          }}
                        >
                          View
                        </button>
                        {canRemind ? (
                          <button
                            type="button"
                            disabled={busyId === inv.id}
                            className="touch-manipulation rounded-lg bg-button text-button-text px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                            onClick={async () => {
                              setBusyId(inv.id);
                              try {
                                await billingService.markInvoicePaid(inv.id);
                                notificationService.success('Marked paid');
                                await load();
                              } catch (err) {
                                notificationService.error(getApiErrorMessage(err, 'Mark paid failed'));
                              } finally {
                                setBusyId(null);
                              }
                            }}
                          >
                            Mark paid
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </AdminMobileCard>
              );
            })}
            desktop={
              <table className="min-w-full text-sm text-left">
                <thead className="bg-foreground/5 text-foreground/60">
                  <tr>
                    <th className="px-4 py-3 font-semibold w-10">
                      <input
                        type="checkbox"
                        aria-label="Select all unpaid"
                        checked={unpaid.length > 0 && unpaid.every((i) => selected[i.id])}
                        onChange={(e) => {
                          const next: Record<string, boolean> = {};
                          if (e.target.checked) {
                            unpaid.forEach((i) => {
                              next[i.id] = true;
                            });
                          }
                          setSelected(next);
                        }}
                      />
                    </th>
                    <th className="px-4 py-3 font-semibold">Tenant</th>
                    <th className="px-4 py-3 font-semibold">Type</th>
                    <th className="px-4 py-3 font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Created</th>
                    <th className="px-4 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="border-t border-foreground/10">
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          aria-label={`Select invoice ${inv.id}`}
                          checked={Boolean(selected[inv.id])}
                          onChange={(e) =>
                            setSelected((s) => ({ ...s, [inv.id]: e.target.checked }))
                          }
                        />
                      </td>
                      <td className="px-4 py-3 break-words">
                        {inv.tenantName || inv.tenantId.slice(0, 8)}
                        {inv.referenceId ? (
                          <div className="text-xs text-foreground/50">{inv.referenceId}</div>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">{inv.invoiceType}</td>
                      <td className="px-4 py-3 tabular-nums">
                        {inv.currency} {inv.amount.toLocaleString()}
                      </td>
                      <td className="px-4 py-3">{inv.status}</td>
                      <td className="px-4 py-3 text-foreground/70">
                        {new Date(inv.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            className="touch-manipulation rounded-lg border border-foreground/20 px-2 py-1 text-xs font-semibold"
                            onClick={async () => {
                              try {
                                const detail = await billingService.getInvoiceDetail(inv.id);
                                const w = window.open('', '_blank');
                                if (w) {
                                  w.document.write(detail.html);
                                  w.document.close();
                                }
                              } catch (err) {
                                notificationService.error(getApiErrorMessage(err, 'Open invoice failed'));
                              }
                            }}
                          >
                            View
                          </button>
                          {inv.status !== 'Paid' &&
                          inv.status !== 'Cancelled' &&
                          inv.status !== 'Refunded' ? (
                            <>
                              <button
                                type="button"
                                disabled={busyId === inv.id}
                                className="touch-manipulation rounded-lg bg-button text-button-text px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                                onClick={async () => {
                                  setBusyId(inv.id);
                                  try {
                                    await billingService.markInvoicePaid(inv.id);
                                    notificationService.success('Marked paid');
                                    await load();
                                  } catch (err) {
                                    notificationService.error(getApiErrorMessage(err, 'Mark paid failed'));
                                  } finally {
                                    setBusyId(null);
                                  }
                                }}
                              >
                                Mark paid
                              </button>
                              <button
                                type="button"
                                disabled={busyId === inv.id}
                                className="touch-manipulation rounded-lg border border-foreground/20 px-2 py-1 text-xs font-semibold disabled:opacity-40"
                                onClick={async () => {
                                  setBusyId(inv.id);
                                  try {
                                    await billingService.remindInvoice(inv.id);
                                    notificationService.success('Reminder emailed');
                                  } catch (err) {
                                    notificationService.error(getApiErrorMessage(err, 'Reminder failed'));
                                  } finally {
                                    setBusyId(null);
                                  }
                                }}
                              >
                                Remind
                              </button>
                              <button
                                type="button"
                                disabled={busyId === inv.id}
                                className="touch-manipulation rounded-lg border border-foreground/20 px-2 py-1 text-xs font-semibold disabled:opacity-40"
                                onClick={async () => {
                                  if (!confirm('Cancel this invoice?')) return;
                                  setBusyId(inv.id);
                                  try {
                                    await billingService.cancelInvoice(inv.id);
                                    notificationService.success('Cancelled');
                                    await load();
                                  } catch (err) {
                                    notificationService.error(getApiErrorMessage(err, 'Cancel failed'));
                                  } finally {
                                    setBusyId(null);
                                  }
                                }}
                              >
                                Cancel
                              </button>
                            </>
                          ) : null}
                          {inv.status === 'Paid' ? (
                            <button
                              type="button"
                              disabled={busyId === inv.id}
                              className="touch-manipulation rounded-lg border border-red-400/40 text-red-700 px-2 py-1 text-xs font-semibold disabled:opacity-40"
                              onClick={async () => {
                                if (!confirm('Mark invoice as refunded?')) return;
                                setBusyId(inv.id);
                                try {
                                  await billingService.refundInvoice(inv.id);
                                  notificationService.success('Refunded');
                                  await load();
                                } catch (err) {
                                  notificationService.error(getApiErrorMessage(err, 'Refund failed'));
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                            >
                              Refund
                            </button>
                          ) : null}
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
    </PlatformShell>
  );
}
