import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { AdminShell } from '@/components/admin/AdminShell';
import { useAuth } from '@/context/AuthContext';
import { canManageStore, canManagePlatform } from '@/lib/storeAccess';
import { couponService, Coupon } from '@/services/couponService';
import { CouponForm } from '@/components/CouponForm';
import { notificationService } from '@/services/notificationService';
import { AdminListSkeleton } from '@/components/skeletons/AppSkeletons';
import { Pagination } from '@/components/Pagination';
import {
  adminGridTableClassName,
  adminGridHeadClassName,
  adminGridHeadCellClassName,
  adminGridBodyClassName,
  adminGridRowClassName,
  adminGridCellClassName,
  adminPrimaryButtonClassName,
  adminPageShellClassName,
} from '@/lib/adminFormStyles';
import { AdminDataList, AdminMobileCard } from '@/components/admin/AdminDataList';
import { adminDashboardHref, getAdminReturnTab, getAdminBackLabel } from '@/lib/adminDashboard';
import {
  AdminActiveStatusFilter,
  AdminStatusCell,
  AdminStatusFilter,
} from '@/components/admin/AdminActiveStatus';
import { useCurrency } from '@/context/CurrencyContext';

export default function AdminCoupons() {
  const { format } = useCurrency();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const dashboardReturnTab = getAdminReturnTab('metrics');
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 10,
    totalCount: 0,
    totalPages: 0,
  });
  const [statusFilter, setStatusFilter] = useState<AdminActiveStatusFilter>('all');
  const [togglingStatusId, setTogglingStatusId] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !canManageStore(user)) {
      router.replace(isAuthenticated ? '/' : '/login?redirect=' + encodeURIComponent(router.asPath));
      return;
    }

    fetchCoupons();
  }, [authLoading, isAuthenticated, user, router, pagination.page, pagination.pageSize, statusFilter]);

  const fetchCoupons = async () => {
    try {
      setLoading(true);
      const result = await couponService.getAll({
        page: pagination.page,
        pageSize: pagination.pageSize,
        status: statusFilter,
      });
      
      if (Array.isArray(result)) {
        // Backward compatibility
        setCoupons(result);
        setPagination(prev => ({ ...prev, totalCount: result.length, totalPages: 1 }));
      } else {
        setCoupons(result.coupons);
        setPagination({
          ...pagination,
          totalCount: result.totalCount,
          totalPages: result.totalPages,
        });
      }
    } catch (error) {
      notificationService.error('Failed to load coupons');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (coupon: Omit<Coupon, 'id' | 'createdAt' | 'usageCount'>) => {
    try {
      if (editingCoupon) {
        await couponService.update(editingCoupon.id, coupon);
        notificationService.success('Coupon updated successfully');
      } else {
        await couponService.create(coupon);
        notificationService.success('Coupon created successfully');
      }
      setShowForm(false);
      setEditingCoupon(null);
      fetchCoupons();
    } catch (error: any) {
      notificationService.error(
        error.response?.data?.message || 'Failed to save coupon'
      );
    }
  };

  const handleEdit = (coupon: Coupon) => {
    setEditingCoupon(coupon);
    setShowForm(true);
  };

  const handleToggleStatus = async (coupon: Coupon) => {
    const nextActive = !coupon.isActive;
    const action = nextActive ? 'activate' : 'deactivate';
    if (!confirm(`Are you sure you want to ${action} coupon "${coupon.code}"?`)) return;

    try {
      setTogglingStatusId(coupon.id);
      await couponService.update(coupon.id, { isActive: nextActive });
      notificationService.success(`Coupon ${nextActive ? 'activated' : 'deactivated'}`);
      fetchCoupons();
    } catch (error: any) {
      notificationService.error(error.response?.data?.message || `Failed to ${action} coupon`);
    } finally {
      setTogglingStatusId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this coupon?')) return;

    try {
      await couponService.delete(id);
      notificationService.success('Coupon deleted');
      fetchCoupons();
    } catch (error) {
      notificationService.error('Failed to delete coupon');
    }
  };

  if (authLoading) {
    return (
      <AdminShell>
        <div className="min-h-screen flex items-center justify-center">
          <AdminListSkeleton />
        </div>
      </AdminShell>
    );
  }

  if (!isAuthenticated || !canManageStore(user)) {
    return null;
  }

  if (loading) {
    return (
      <AdminShell>
        <div className="min-h-screen flex items-center justify-center">
          <AdminListSkeleton />
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <div className={`${adminPageShellClassName} bg-primary min-h-screen`}>
        <div className="mb-4">
          <Link
            href={adminDashboardHref(dashboardReturnTab)}
            className="inline-flex items-center text-button hover:text-button-200 font-medium transition-colors"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            {getAdminBackLabel(dashboardReturnTab)}
          </Link>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <h1 className="text-4xl font-bold text-foreground">Admin - Coupons</h1>
          <div className="flex flex-wrap items-center gap-3">
            <AdminStatusFilter
              value={statusFilter}
              onChange={(value) => {
                setStatusFilter(value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
            />
            <button
            onClick={() => {
              setEditingCoupon(null);
              setShowForm(true);
            }}
            className={adminPrimaryButtonClassName}
          >
            Create Coupon
          </button>
          </div>
        </div>

        {showForm ? (
          <div className="bg-primary/80 backdrop-blur-xl rounded-3xl shadow-glass-lg p-8 mb-8 border-2 border-foreground/10">
            <h2 className="text-2xl font-bold text-foreground mb-6">
              {editingCoupon ? 'Edit Coupon' : 'Create New Coupon'}
            </h2>
            <CouponForm
              coupon={editingCoupon || undefined}
              onSubmit={handleCreate}
              onCancel={() => {
                setShowForm(false);
                setEditingCoupon(null);
              }}
            />
          </div>
        ) : (
          <>
            <AdminDataList
              mobile={
                coupons.length === 0 ? (
                  <p className="text-center py-8 text-foreground/50 text-sm">No coupons yet.</p>
                ) : (
                  coupons.map((coupon) => (
                    <AdminMobileCard key={coupon.id}>
                      <div className="flex items-start justify-between gap-3 min-w-0">
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-gold-400 break-words">{coupon.code}</p>
                          <p className="text-sm text-foreground/70 mt-0.5">{coupon.discountType}</p>
                        </div>
                        <AdminStatusCell
                          isActive={coupon.isActive}
                          onToggle={() => handleToggleStatus(coupon)}
                          disabled={togglingStatusId === coupon.id}
                        />
                      </div>
                      <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1 text-sm min-w-0">
                        <div>
                          <dt className="text-foreground/50 text-xs">Value</dt>
                          <dd className="font-semibold tabular-nums">
                            {coupon.discountType === 'Percentage'
                              ? `${coupon.discountValue}%`
                              : format(coupon.discountValue)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-foreground/50 text-xs">Min purchase</dt>
                          <dd className="tabular-nums">{format(coupon.minPurchaseAmount)}</dd>
                        </div>
                        <div>
                          <dt className="text-foreground/50 text-xs">Usage</dt>
                          <dd className="tabular-nums">
                            {coupon.usageCount || 0}
                            {coupon.usageLimit != null ? ` / ${coupon.usageLimit}` : ''}
                          </dd>
                        </div>
                      </dl>
                      <div className="mt-3 flex flex-wrap gap-3 border-t border-foreground/10 pt-3">
                        <button
                          type="button"
                          onClick={() => handleEdit(coupon)}
                          className="touch-manipulation text-button hover:text-button-200 font-semibold transition-colors min-h-[44px] px-1"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(coupon.id)}
                          className="touch-manipulation text-red-400 hover:text-red-300 font-semibold transition-colors min-h-[44px] px-1"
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
                      <th className={adminGridHeadCellClassName}>Code</th>
                      <th className={adminGridHeadCellClassName}>Type</th>
                      <th className={adminGridHeadCellClassName}>Value</th>
                      <th className={adminGridHeadCellClassName}>Min Purchase</th>
                      <th className={adminGridHeadCellClassName}>Usage</th>
                      <th className={adminGridHeadCellClassName}>Status</th>
                      <th className={adminGridHeadCellClassName}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className={adminGridBodyClassName}>
                    {coupons.map((coupon) => (
                      <tr key={coupon.id} className={`group ${adminGridRowClassName}`}>
                        <td className={`${adminGridCellClassName} whitespace-nowrap`}>
                          <span className="font-bold text-gold-400">{coupon.code}</span>
                        </td>
                        <td className={`${adminGridCellClassName} whitespace-nowrap text-foreground/70`}>
                          {coupon.discountType}
                        </td>
                        <td className={`${adminGridCellClassName} whitespace-nowrap`}>
                          <span className="text-sm font-bold text-foreground tabular-nums">
                            {coupon.discountType === 'Percentage'
                              ? `${coupon.discountValue}%`
                              : format(coupon.discountValue)}
                          </span>
                        </td>
                        <td className={`${adminGridCellClassName} whitespace-nowrap text-foreground/70 tabular-nums`}>
                          {format(coupon.minPurchaseAmount)}
                        </td>
                        <td className={`${adminGridCellClassName} whitespace-nowrap`}>
                          <span className="text-sm font-semibold text-foreground tabular-nums">
                            {coupon.usageCount || 0}
                            {coupon.usageLimit && <span className="text-foreground/50"> / {coupon.usageLimit}</span>}
                          </span>
                        </td>
                        <td className={`${adminGridCellClassName} whitespace-nowrap`}>
                          <AdminStatusCell
                            isActive={coupon.isActive}
                            onToggle={() => handleToggleStatus(coupon)}
                            disabled={togglingStatusId === coupon.id}
                          />
                        </td>
                        <td className={`${adminGridCellClassName} whitespace-nowrap`}>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => handleEdit(coupon)}
                              className="touch-manipulation text-button hover:text-button-200 font-semibold transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(coupon.id)}
                              className="touch-manipulation text-red-400 hover:text-red-300 font-semibold transition-colors"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              }
            />
            <Pagination
              page={pagination.page}
              pageSize={pagination.pageSize}
              totalCount={pagination.totalCount}
              totalPages={pagination.totalPages}
              onPageChange={(page) => setPagination({ ...pagination, page })}
            />
          </>
        )}
      </div>
    </AdminShell>
  );
}

