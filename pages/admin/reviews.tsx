import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { AdminShell } from '@/components/admin/AdminShell';
import { SEO } from '@/components/SEO';
import { AdminListSkeleton } from '@/components/skeletons/AppSkeletons';
import { useAuth } from '@/context/AuthContext';
import { canManageStore } from '@/lib/storeAccess';
import { notificationService } from '@/services/notificationService';
import { adminReviewService, type AdminReview } from '@/services/adminReviewService';
import { adminDashboardHref, getAdminReturnTab, getAdminBackLabel } from '@/lib/adminDashboard';
import { getApiErrorMessage } from '@/lib/apiError';
import {
  adminGridTableClassName,
  adminGridHeadClassName,
  adminGridHeadCellClassName,
  adminGridBodyClassName,
  adminGridRowClassName,
  adminGridCellClassName,
  adminGridMutedTextClassName,
  adminGridEmptyClassName,
  adminPageShellClassName,
} from '@/lib/adminFormStyles';
import { AdminDataList, AdminMobileCard } from '@/components/admin/AdminDataList';

type StatusFilter = 'pending' | 'published' | 'all';

export default function AdminReviewsPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const dashboardReturnTab = getAdminReturnTab('metrics');
  const [status, setStatus] = useState<StatusFilter>('pending');
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async (nextStatus = status) => {
    setLoading(true);
    try {
      const rows = await adminReviewService.list(nextStatus);
      setReviews(rows);
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Failed to load reviews'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !canManageStore(user)) {
      router.replace(isAuthenticated ? '/' : '/login?redirect=' + encodeURIComponent(router.asPath));
      return;
    }
    void load(status);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isAuthenticated, user, router, status]);

  const setPublished = async (review: AdminReview, isPublished: boolean) => {
    setBusyId(review.id);
    try {
      await adminReviewService.setPublished(review.id, isPublished);
      notificationService.success(isPublished ? 'Review published' : 'Review unpublished');
      await load(status);
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Could not update review'));
    } finally {
      setBusyId(null);
    }
  };

  const removeReview = async (review: AdminReview) => {
    if (!window.confirm('Delete this review permanently?')) return;
    setBusyId(review.id);
    try {
      await adminReviewService.delete(review.id);
      notificationService.success('Review deleted');
      await load(status);
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Could not delete review'));
    } finally {
      setBusyId(null);
    }
  };

  const filterBtn = (id: StatusFilter, label: string) => (
    <button
      key={id}
      type="button"
      onClick={() => setStatus(id)}
      className={`touch-manipulation rounded-xl px-4 py-2 text-sm font-semibold ${
        status === id ? 'bg-button text-button-text' : 'border border-foreground/20 text-foreground/80'
      }`}
    >
      {label}
    </button>
  );

  if (authLoading) {
    return (
      <AdminShell>
        <div className="flex justify-center py-24">
          <AdminListSkeleton />
        </div>
      </AdminShell>
    );
  }

  if (!isAuthenticated || !canManageStore(user)) {
    return null;
  }

  return (
    <AdminShell>
      <SEO title="Review moderation" noindex />
      <div className={adminPageShellClassName}>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href={adminDashboardHref(dashboardReturnTab)}
              className="text-sm text-foreground/60 hover:text-button"
            >
              ← {getAdminBackLabel(dashboardReturnTab)}
            </Link>
            <h1 className="mt-2 text-2xl font-bold text-foreground md:text-3xl">Review moderation</h1>
            <p className="mt-1 text-sm text-foreground/60">
              New reviews stay hidden until you publish them.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {filterBtn('pending', 'Pending')}
            {filterBtn('published', 'Published')}
            {filterBtn('all', 'All')}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <AdminListSkeleton />
          </div>
        ) : (
          <AdminDataList
            mobile={
              reviews.length === 0 ? (
                <p className="text-center py-8 text-foreground/50 text-sm">
                  No {status === 'all' ? '' : `${status} `}reviews.
                </p>
              ) : (
                reviews.map((r) => (
                  <AdminMobileCard key={r.id}>
                    <div className="flex items-start justify-between gap-3 min-w-0">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-foreground break-words">{r.productName || 'Product'}</p>
                        <p className={adminGridMutedTextClassName}>{r.authorName}</p>
                      </div>
                      <span className="shrink-0 tabular-nums text-sm font-semibold">{r.rating}/5</span>
                    </div>
                    {r.title ? <p className="mt-2 font-medium break-words">{r.title}</p> : null}
                    <p className="text-sm text-foreground/70 break-words mt-1">{r.body}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                          r.isPublished
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {r.isPublished ? 'Published' : 'Pending'}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-foreground/10 pt-3">
                      {r.isPublished ? (
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => void setPublished(r, false)}
                          className="touch-manipulation min-h-[44px] rounded-lg border border-foreground/20 px-3 py-1.5 text-sm font-semibold disabled:opacity-50"
                        >
                          Unpublish
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => void setPublished(r, true)}
                          className="touch-manipulation min-h-[44px] rounded-lg bg-button px-3 py-1.5 text-sm font-semibold text-button-text disabled:opacity-50"
                        >
                          Publish
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => void removeReview(r)}
                        className="touch-manipulation min-h-[44px] rounded-lg border border-red-400/40 px-3 py-1.5 text-sm font-semibold text-red-700 disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  </AdminMobileCard>
                ))
              )
            }
            desktop={
              <table className={adminGridTableClassName}>
                <thead className={adminGridHeadClassName}>
                  <tr>
                    <th className={adminGridHeadCellClassName}>Product</th>
                    <th className={adminGridHeadCellClassName}>Rating</th>
                    <th className={adminGridHeadCellClassName}>Review</th>
                    <th className={adminGridHeadCellClassName}>Status</th>
                    <th className={adminGridHeadCellClassName}>Actions</th>
                  </tr>
                </thead>
                <tbody className={adminGridBodyClassName}>
                  {reviews.length === 0 ? (
                    <tr>
                      <td colSpan={5} className={adminGridEmptyClassName}>
                        No {status === 'all' ? '' : `${status} `}reviews.
                      </td>
                    </tr>
                  ) : (
                    reviews.map((r) => (
                      <tr key={r.id} className={adminGridRowClassName}>
                        <td className={adminGridCellClassName}>
                          <p className="font-medium break-words">{r.productName || 'Product'}</p>
                          <p className={adminGridMutedTextClassName}>{r.authorName}</p>
                        </td>
                        <td className={adminGridCellClassName}>
                          <span className="tabular-nums">{r.rating}/5</span>
                        </td>
                        <td className={`${adminGridCellClassName} max-w-md`}>
                          {r.title ? <p className="font-medium break-words">{r.title}</p> : null}
                          <p className="text-sm text-foreground/70 break-words">{r.body}</p>
                        </td>
                        <td className={adminGridCellClassName}>
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                              r.isPublished
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {r.isPublished ? 'Published' : 'Pending'}
                          </span>
                        </td>
                        <td className={adminGridCellClassName}>
                          <div className="flex flex-wrap gap-2">
                            {r.isPublished ? (
                              <button
                                type="button"
                                disabled={busyId === r.id}
                                onClick={() => void setPublished(r, false)}
                                className="touch-manipulation rounded-lg border border-foreground/20 px-3 py-1.5 text-sm font-semibold disabled:opacity-50"
                              >
                                Unpublish
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busyId === r.id}
                                onClick={() => void setPublished(r, true)}
                                className="touch-manipulation rounded-lg bg-button px-3 py-1.5 text-sm font-semibold text-button-text disabled:opacity-50"
                              >
                                Publish
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busyId === r.id}
                              onClick={() => void removeReview(r)}
                              className="touch-manipulation rounded-lg border border-red-400/40 px-3 py-1.5 text-sm font-semibold text-red-700 disabled:opacity-50"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            }
          />
        )}
      </div>
    </AdminShell>
  );
}
