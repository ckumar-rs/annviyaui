import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { AdminShell } from '@/components/admin/AdminShell';
import { SEO } from '@/components/SEO';
import { AdminFormSkeleton } from '@/components/skeletons/AppSkeletons';
import { useAuth } from '@/context/AuthContext';
import { canManageStore, isStoreOwner } from '@/lib/storeAccess';
import { notificationService } from '@/services/notificationService';
import { getApiErrorMessage } from '@/lib/apiError';
import {
  teamService,
  type TeamInvite,
  type TeamMember,
} from '@/services/teamService';

export default function AdminTeamPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [invites, setInvites] = useState<TeamInvite[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'Owner' | 'Admin'>('Admin');
  const [inviting, setInviting] = useState(false);
  const [manualLink, setManualLink] = useState<string | null>(null);

  const reload = async () => {
    const [m, i] = await Promise.all([teamService.listMembers(), teamService.listInvites()]);
    setMembers(m);
    setInvites(i);
  };

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !isStoreOwner(user)) {
      router.replace(
        !isAuthenticated
          ? '/login?redirect=' + encodeURIComponent(router.asPath)
          : canManageStore(user)
            ? '/admin'
            : '/'
      );
      return;
    }
    reload()
      .catch((err) => notificationService.error(getApiErrorMessage(err, 'Failed to load team')))
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated, user, router]);

  const onInvite = async (e: FormEvent) => {
    e.preventDefault();
    const email = inviteEmail.trim().toLowerCase();
    if (!email) {
      notificationService.error('Email is required');
      return;
    }
    setInviting(true);
    setManualLink(null);
    try {
      const created = await teamService.invite(email, inviteRole);
      setInviteEmail('');
      if (created.inviteLink) {
        setManualLink(created.inviteLink);
      }
      if (created.emailSent) {
        notificationService.success(`Invite emailed to ${created.email}`);
      } else if (created.inviteLink) {
        notificationService.success('Invite created — copy the link below');
      } else {
        notificationService.success('Invite created');
      }
      await reload();
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Could not send invite'));
    } finally {
      setInviting(false);
    }
  };

  const onRevoke = async (id: string) => {
    try {
      await teamService.revokeInvite(id);
      notificationService.success('Invite revoked');
      await reload();
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Could not revoke invite'));
    }
  };

  const onRemove = async (userId: string) => {
    if (!window.confirm('Remove this team member?')) return;
    try {
      await teamService.removeMember(userId);
      notificationService.success('Member removed');
      await reload();
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Could not remove member'));
    }
  };

  const onRoleChange = async (userId: string, role: 'Owner' | 'Admin') => {
    try {
      await teamService.changeRole(userId, role);
      notificationService.success('Role updated');
      await reload();
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Could not update role'));
    }
  };

  const copyLink = async () => {
    if (!manualLink) return;
    try {
      await navigator.clipboard.writeText(manualLink);
      notificationService.success('Invite link copied');
    } catch {
      notificationService.error('Copy failed — select the link manually');
    }
  };

  if (authLoading || loading) {
    return (
      <AdminShell>
        <SEO title="Team" noindex />
        <AdminFormSkeleton />
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <SEO title="Team" noindex />
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-6 sm:px-6">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Team</h1>
          <p className="mt-1 text-sm text-foreground/70">
            Invite owners and admins. Members sign in with the invited email to join.
          </p>
        </div>

        <section className="rounded-xl border border-foreground/10 bg-foreground/5 p-4 sm:p-6">
          <h2 className="text-lg font-medium text-foreground">Invite someone</h2>
          <form onSubmit={onInvite} className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
            <label className="min-w-0 flex-1">
              <span className="text-xs font-medium text-foreground/80">Email</span>
              <input
                type="email"
                className="mt-1 w-full rounded-lg border border-foreground/20 bg-contrast px-3 py-2 text-sm text-foreground"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="colleague@example.com"
                autoComplete="off"
              />
            </label>
            <label className="w-full sm:w-36">
              <span className="text-xs font-medium text-foreground/80">Role</span>
              <select
                className="mt-1 w-full rounded-lg border border-foreground/20 bg-contrast px-3 py-2 text-sm text-foreground"
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as 'Owner' | 'Admin')}
              >
                <option value="Admin">Admin</option>
                <option value="Owner">Owner</option>
              </select>
            </label>
            <button
              type="submit"
              disabled={inviting}
              className="rounded-lg bg-button px-4 py-2 text-sm font-medium text-button-text touch-manipulation disabled:opacity-60"
            >
              {inviting ? 'Sending…' : 'Send invite'}
            </button>
          </form>
          {manualLink ? (
            <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
              <p className="text-foreground/90">Email is not configured — share this link:</p>
              <p className="mt-2 break-all font-mono text-xs text-foreground">{manualLink}</p>
              <button
                type="button"
                onClick={copyLink}
                className="mt-2 text-sm font-medium text-teal-300 underline touch-manipulation"
              >
                Copy link
              </button>
            </div>
          ) : null}
        </section>

        <section>
          <h2 className="text-lg font-medium text-foreground">Members</h2>
          <ul className="mt-3 divide-y divide-foreground/10 rounded-xl border border-foreground/10">
            {members.length === 0 ? (
              <li className="p-4 text-sm text-foreground/60">No members yet.</li>
            ) : (
              members.map((m) => (
                <li
                  key={m.userId}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="break-words font-medium text-foreground">{m.name || m.email}</p>
                    <p className="break-all text-xs text-foreground/60">{m.email}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      className="rounded-lg border border-foreground/20 bg-contrast px-2 py-1.5 text-sm"
                      value={m.role}
                      disabled={m.userId === user?.id}
                      onChange={(e) => onRoleChange(m.userId, e.target.value as 'Owner' | 'Admin')}
                    >
                      <option value="Admin">Admin</option>
                      <option value="Owner">Owner</option>
                    </select>
                    {m.userId !== user?.id ? (
                      <button
                        type="button"
                        onClick={() => onRemove(m.userId)}
                        className="rounded-lg border border-red-500/40 px-3 py-1.5 text-sm text-red-300 touch-manipulation"
                      >
                        Remove
                      </button>
                    ) : (
                      <span className="text-xs text-foreground/50">You</span>
                    )}
                  </div>
                </li>
              ))
            )}
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-medium text-foreground">Invites</h2>
          <ul className="mt-3 divide-y divide-foreground/10 rounded-xl border border-foreground/10">
            {invites.length === 0 ? (
              <li className="p-4 text-sm text-foreground/60">No invites yet.</li>
            ) : (
              invites.map((inv) => (
                <li
                  key={inv.id}
                  className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="break-all text-sm font-medium text-foreground">{inv.email}</p>
                    <p className="text-xs text-foreground/60">
                      {inv.role} · {inv.status}
                      {inv.status === 'Pending' ? ` · expires ${new Date(inv.expiresAt).toLocaleDateString()}` : ''}
                    </p>
                  </div>
                  {inv.status === 'Pending' ? (
                    <button
                      type="button"
                      onClick={() => onRevoke(inv.id)}
                      className="shrink-0 rounded-lg border border-foreground/20 px-3 py-1.5 text-sm touch-manipulation"
                    >
                      Revoke
                    </button>
                  ) : null}
                </li>
              ))
            )}
          </ul>
        </section>
      </div>
    </AdminShell>
  );
}