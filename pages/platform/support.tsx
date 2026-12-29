import { FormEvent, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { PlatformShell } from '@/components/admin/PlatformShell';
import { SEO } from '@/components/SEO';
import { PlatformPageSkeleton } from '@/components/skeletons/AppSkeletons';
import { useAuth } from '@/context/AuthContext';
import { canManagePlatform } from '@/lib/storeAccess';
import { notificationService } from '@/services/notificationService';
import {
  PlatformSupportTicket,
  PlatformTenant,
  platformService,
} from '@/services/platformService';
import { getApiErrorMessage } from '@/lib/apiError';
import { setImpersonation } from '@/lib/tenantAdminSession';

const STATUSES = ['Open', 'InProgress', 'Resolved', 'Closed'] as const;
const PRIORITIES = ['Low', 'Normal', 'High', 'Urgent'] as const;

export default function PlatformSupportPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const queryTenantId =
    typeof router.query.tenantId === 'string' ? router.query.tenantId : '';

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [tickets, setTickets] = useState<PlatformSupportTicket[]>([]);
  const [tenants, setTenants] = useState<PlatformTenant[]>([]);
  const [slaHours, setSlaHours] = useState(24);
  const [slaNote, setSlaNote] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [tenantFilter, setTenantFilter] = useState(queryTenantId);
  const [form, setForm] = useState({
    tenantId: queryTenantId,
    subject: '',
    body: '',
    priority: 'Normal',
    requesterEmail: '',
  });

  const load = async (tenantId?: string, status?: string) => {
    const [t, tk, settings] = await Promise.all([
      platformService.listTenants(),
      platformService.listSupportTickets({
        tenantId: tenantId || undefined,
        status: status || undefined,
      }),
      platformService.getNotificationSettings().catch(() => null),
    ]);
    setTenants(t);
    setTickets(tk);
    if (settings) {
      setSlaHours(settings.supportSlaHours ?? 24);
      setSlaNote(settings.supportSlaNote ?? '');
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !canManagePlatform(user)) {
      router.replace(isAuthenticated ? '/' : '/platform/login');
      return;
    }
    const tid = typeof router.query.tenantId === 'string' ? router.query.tenantId : '';
    setTenantFilter(tid);
    setForm((f) => ({ ...f, tenantId: tid || f.tenantId }));
    load(tid, statusFilter)
      .catch((err) => notificationService.error(getApiErrorMessage(err, 'Failed to load tickets')))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isAuthenticated, user, router.query.tenantId]);

  const openCount = useMemo(
    () => tickets.filter((t) => t.status === 'Open' || t.status === 'InProgress').length,
    [tickets]
  );

  const refresh = async () => {
    setBusyId('reload');
    try {
      await load(tenantFilter || undefined, statusFilter || undefined);
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Reload failed'));
    } finally {
      setBusyId(null);
    }
  };

  const createTicket = async (e: FormEvent) => {
    e.preventDefault();
    setBusyId('create');
    try {
      await platformService.createSupportTicket({
        tenantId: form.tenantId,
        subject: form.subject.trim(),
        body: form.body.trim(),
        priority: form.priority,
        requesterEmail: form.requesterEmail.trim() || undefined,
      });
      notificationService.success('Ticket created');
      setForm((f) => ({ ...f, subject: '', body: '', requesterEmail: '' }));
      await load(tenantFilter || undefined, statusFilter || undefined);
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Could not create ticket'));
    } finally {
      setBusyId(null);
    }
  };

  const updateTicket = async (
    id: string,
    payload: { status?: string; priority?: string; resolutionNote?: string }
  ) => {
    setBusyId(id);
    try {
      await platformService.updateSupportTicket(id, payload);
      notificationService.success('Ticket updated');
      await load(tenantFilter || undefined, statusFilter || undefined);
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Update failed'));
    } finally {
      setBusyId(null);
    }
  };

  const inputClass =
    'mt-1 w-full rounded-xl border border-foreground/20 bg-contrast text-foreground px-3 py-2';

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
      <SEO title="Platform support" noindex />
      <div className="page-shell py-8 max-w-6xl mx-auto px-4 overflow-x-hidden">
        <h1 className="text-3xl font-bold text-foreground mt-2 mb-2">Support</h1>
        <p className="text-foreground/70 mb-2">
          Per-store tickets for platform ops. Open a merchant store only when you need to act inside
          their admin.
        </p>
        <p className="mb-6 rounded-xl border border-foreground/10 bg-contrast px-4 py-3 text-sm text-foreground/80">
          Target first response: <span className="font-semibold tabular-nums">{slaHours}h</span>
          {slaNote ? <span className="text-foreground/60"> — {slaNote}</span> : null}
          <span className="text-foreground/50"> · edit in </span>
          <Link href="/platform/settings" className="font-medium text-button hover:underline">
            Settings
          </Link>
        </p>

        <div className="flex flex-wrap gap-3 mb-6 items-end">
          <label className="text-sm text-foreground/80">
            Tenant
            <select
              className={inputClass}
              value={tenantFilter}
              onChange={(e) => setTenantFilter(e.target.value)}
            >
              <option value="">All tenants</option>
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.storeName || t.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-foreground/80">
            Status
            <select
              className={inputClass}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={busyId === 'reload'}
            onClick={refresh}
            className="touch-manipulation rounded-xl bg-button text-button-text px-4 py-2.5 text-sm font-semibold disabled:opacity-40"
          >
            Apply filters
          </button>
          <p className="text-sm text-foreground/60 pb-2">{openCount} open in view</p>
        </div>

        <form
          onSubmit={createTicket}
          className="rounded-2xl border border-foreground/10 bg-contrast p-5 space-y-3 mb-8 shadow-sm"
        >
          <h2 className="text-lg font-semibold text-foreground">New ticket</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-sm text-foreground/80 sm:col-span-2">
              Store / tenant
              <select
                required
                className={inputClass}
                value={form.tenantId}
                onChange={(e) => setForm((f) => ({ ...f, tenantId: e.target.value }))}
              >
                <option value="">Select tenant…</option>
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.storeName || t.name} ({t.slug})
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm text-foreground/80 sm:col-span-2">
              Subject
              <input
                required
                className={inputClass}
                value={form.subject}
                onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
              />
            </label>
            <label className="text-sm text-foreground/80 sm:col-span-2">
              Details
              <textarea
                rows={3}
                className={inputClass}
                value={form.body}
                onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
              />
            </label>
            <label className="text-sm text-foreground/80">
              Priority
              <select
                className={inputClass}
                value={form.priority}
                onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm text-foreground/80">
              Requester email
              <input
                type="email"
                className={inputClass}
                value={form.requesterEmail}
                onChange={(e) => setForm((f) => ({ ...f, requesterEmail: e.target.value }))}
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={busyId === 'create'}
            className="touch-manipulation rounded-xl bg-button text-button-text px-4 py-2.5 text-sm font-semibold disabled:opacity-40"
          >
            Create ticket
          </button>
        </form>

        {tickets.length === 0 ? (
          <div className="rounded-2xl border border-foreground/10 bg-contrast p-8 text-foreground/70">
            No tickets match these filters.
          </div>
        ) : (
          <ul className="space-y-4">
            {tickets.map((tk) => {
              const tenant = tenants.find((t) => t.id === tk.tenantId);
              const open = tk.status === 'Open' || tk.status === 'InProgress';
              const dueMs =
                new Date(tk.createdAt).getTime() + slaHours * 60 * 60 * 1000;
              const remainingMs = dueMs - Date.now();
              const overdue = open && remainingMs < 0;
              const hoursLeft = Math.ceil(remainingMs / (60 * 60 * 1000));
              return (
                <li
                  key={tk.id}
                  className={`rounded-2xl border bg-contrast p-4 space-y-3 shadow-sm ${
                    overdue
                      ? 'border-red-400/40'
                      : 'border-foreground/10'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground break-words">{tk.subject}</p>
                      <p className="text-sm text-foreground/60">
                        {tk.storeName || tk.tenantName}
                        {tk.requesterEmail ? ` · ${tk.requesterEmail}` : ''}
                      </p>
                      <p className="text-xs text-foreground/50 mt-1">
                        {new Date(tk.createdAt).toLocaleString()} · {tk.priority}
                        {open ? (
                          <>
                            {' · '}
                            <span
                              className={
                                overdue
                                  ? 'font-semibold text-red-700'
                                  : hoursLeft <= 4
                                    ? 'font-semibold text-amber-800'
                                    : 'text-foreground/60'
                              }
                            >
                              {overdue
                                ? `SLA ${Math.abs(hoursLeft)}h overdue`
                                : `SLA ${hoursLeft}h left`}
                            </span>
                          </>
                        ) : null}
                      </p>
                      {slaNote && open ? (
                        <p className="text-[11px] text-foreground/40 mt-0.5">{slaNote}</p>
                      ) : null}
                    </div>
                    <span className="shrink-0 rounded-lg bg-foreground/10 px-2 py-1 text-xs font-semibold">
                      {tk.status}
                    </span>
                  </div>
                  {tk.body ? (
                    <p className="text-sm text-foreground/80 whitespace-pre-wrap break-words">{tk.body}</p>
                  ) : null}
                  {tk.resolutionNote ? (
                    <p className="text-sm text-foreground/60">
                      Note: <span className="text-foreground/80">{tk.resolutionNote}</span>
                    </p>
                  ) : null}
                  <div className="flex flex-wrap gap-2">
                    <select
                      className="rounded-lg border border-foreground/20 bg-contrast px-2 py-1.5 text-xs"
                      defaultValue=""
                      disabled={busyId === tk.id}
                      onChange={(e) => {
                        if (e.target.value) updateTicket(tk.id, { status: e.target.value });
                        e.target.value = '';
                      }}
                    >
                      <option value="">Set status…</option>
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <select
                      className="rounded-lg border border-foreground/20 bg-contrast px-2 py-1.5 text-xs"
                      defaultValue=""
                      disabled={busyId === tk.id}
                      onChange={(e) => {
                        if (e.target.value) updateTicket(tk.id, { priority: e.target.value });
                        e.target.value = '';
                      }}
                    >
                      <option value="">Set priority…</option>
                      {PRIORITIES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="touch-manipulation rounded-lg border border-foreground/20 px-3 py-1.5 text-xs font-semibold"
                      onClick={() => {
                        const note = window.prompt('Resolution note', tk.resolutionNote || '');
                        if (note != null) updateTicket(tk.id, { resolutionNote: note });
                      }}
                    >
                      Add note
                    </button>
                    {tenant ? (
                      <button
                        type="button"
                        disabled={busyId === `imp-${tenant.id}`}
                        className="touch-manipulation rounded-lg bg-button text-button-text px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                        onClick={async () => {
                          setBusyId(`imp-${tenant.id}`);
                          try {
                            const session = await platformService.startImpersonation(tenant.id);
                            setImpersonation(
                              session.tenantId,
                              session.tenantName,
                              session.expiresAt
                            );
                            router.push('/admin');
                          } catch (err) {
                            notificationService.error(
                              getApiErrorMessage(err, 'Could not open store')
                            );
                          } finally {
                            setBusyId(null);
                          }
                        }}
                      >
                        Open store
                      </button>
                    ) : null}
                    <button
                      type="button"
                      disabled={busyId === tk.id}
                      className="touch-manipulation rounded-lg border border-red-400/40 px-3 py-1.5 text-xs font-semibold text-red-700 disabled:opacity-40"
                      onClick={async () => {
                        if (!window.confirm('Delete this support ticket?')) return;
                        setBusyId(tk.id);
                        try {
                          await platformService.deleteSupportTicket(tk.id);
                          notificationService.success('Ticket deleted');
                          await load(tenantFilter || undefined, statusFilter || undefined);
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
              );
            })}
          </ul>
        )}
      </div>
    </PlatformShell>
  );
}
