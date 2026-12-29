import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { AdminShell } from '@/components/admin/AdminShell';
import { useAuth } from '@/context/AuthContext';
import { canManageStore } from '@/lib/storeAccess';
import { customerService, Customer } from '@/services/customerService';
import { notificationService } from '@/services/notificationService';
import { AdminListSkeleton } from '@/components/skeletons/AppSkeletons';
import { Pagination } from '@/components/Pagination';
import { EmptyState } from '@/components/EmptyState';
import {
  adminGridWrapperClassName,
  adminGridScrollClassName,
  adminGridTableClassName,
  adminGridHeadClassName,
  adminGridHeadCellClassName,
  adminGridBodyClassName,
  adminGridRowClassName,
  adminGridCellClassName,
  adminSelectClassName,
  adminSelectOptionProps,
} from '@/lib/adminFormStyles';
import { adminDashboardHref, getAdminReturnTab, getAdminBackLabel } from '@/lib/adminDashboard';
import { useCurrency } from '@/context/CurrencyContext';

type BlockedFilter = 'all' | 'active' | 'blocked';

function isCustomerBlocked(customer: Customer): boolean {
  return Boolean(customer.orderBlockedUntil && new Date(customer.orderBlockedUntil) > new Date());
}

function CustomerStatusBadge({ customer }: { customer: Customer }) {
  if (isCustomerBlocked(customer)) {
    return (
      <span className="px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full bg-red-500/20 text-red-400 border border-red-500/30">
        Blocked
      </span>
    );
  }
  return (
    <span className="px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
      Active
    </span>
  );
}

export default function AdminCustomers() {
  const { format } = useCurrency();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const dashboardReturnTab = getAdminReturnTab('metrics');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const initialLoadDone = useRef(false);
  const [search, setSearch] = useState('');
  const [blockedFilter, setBlockedFilter] = useState<BlockedFilter>('all');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 10,
    totalCount: 0,
    totalPages: 0,
  });

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !canManageStore(user)) {
      router.replace(isAuthenticated ? '/' : '/login?redirect=' + encodeURIComponent(router.asPath));
      return;
    }

    fetchCustomers();
  }, [authLoading, isAuthenticated, user, router, pagination.page, pagination.pageSize, search, blockedFilter]);

  const handlePageSizeChange = (pageSize: number) => {
    setPagination((prev) => ({ ...prev, page: 1, pageSize }));
  };

  const fetchCustomers = async () => {
    try {
      if (!initialLoadDone.current) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      const result = await customerService.getAll(
        pagination.page,
        pagination.pageSize,
        search || undefined,
        blockedFilter
      );

      setCustomers(result.customers);
      setPagination((prev) => ({
        ...prev,
        totalCount: result.totalCount,
        page: result.page,
        pageSize: result.pageSize,
        totalPages: result.totalPages,
      }));
    } catch (error) {
      notificationService.error('Failed to load customers');
    } finally {
      setLoading(false);
      setRefreshing(false);
      initialLoadDone.current = true;
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPagination((prev) => ({ ...prev, page: 1 }));
    fetchCustomers();
  };

  const handlePageChange = (page: number) => {
    setPagination((prev) => ({ ...prev, page }));
  };

  const handleCustomerClick = async (customerId: string) => {
    try {
      const customer = await customerService.getById(customerId);
      setSelectedCustomer(customer as Customer);
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to load customer details';
      notificationService.error(errorMessage);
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

  if (loading && !initialLoadDone.current) {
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
      <div className="w-full min-w-0 max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 overflow-x-hidden">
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
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground">Customer Management</h1>
          <button
            type="button"
            className="touch-manipulation rounded-xl border border-foreground/20 px-4 py-2 text-sm font-semibold text-foreground"
            onClick={async () => {
              try {
                const r = await customerService.sendWinBack(90);
                notificationService.success(`Win-back sent to ${r.sent} customer(s)`);
              } catch {
                notificationService.error('Win-back send failed');
              }
            }}
          >
            Win-back (90+ days)
          </button>
        </div>

        <div className="bg-primary/80 backdrop-blur-xl rounded-2xl shadow-glass-lg p-4 sm:p-6 mb-6 border border-foreground/10">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-4">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email…"
              className="flex-1 min-w-0 px-4 py-3 border border-foreground/20 rounded-xl focus:ring-2 focus:ring-button/50 focus:border-button/50 bg-contrast text-foreground placeholder-foreground/50 transition-all"
            />
            <select
              value={blockedFilter}
              onChange={(e) => {
                setBlockedFilter(e.target.value as BlockedFilter);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className={`${adminSelectClassName} sm:w-44`}
              aria-label="Order status filter"
            >
              <option value="all" {...adminSelectOptionProps}>All statuses</option>
              <option value="active" {...adminSelectOptionProps}>Active only</option>
              <option value="blocked" {...adminSelectOptionProps}>Blocked only</option>
            </select>
            <button
              type="submit"
              className="touch-manipulation bg-button text-button-text px-6 py-3 rounded-xl hover:bg-button-200 font-semibold shadow-lg transition-all"
            >
              Search
            </button>
            {search ? (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setPagination((prev) => ({ ...prev, page: 1 }));
                }}
                className="bg-contrast text-foreground px-6 py-3 rounded-xl hover:bg-foreground/5 font-semibold border border-foreground/20 transition-all"
              >
                Clear
              </button>
            ) : null}
          </form>
        </div>

        <div className={`min-w-0 ${refreshing ? 'opacity-60 pointer-events-none' : ''}`}>
          {customers.length === 0 ? (
            <EmptyState
              variant="default"
              title="No customers found"
              description="Try a different search or status filter."
            />
          ) : (
            <>
              <div className="md:hidden space-y-3 mb-4">
                {customers.map((customer) => (
                  <article
                    key={customer.id}
                    className="rounded-2xl border border-foreground/10 bg-primary/80 p-4 shadow-glass-lg"
                  >
                    <div className="flex items-start justify-between gap-3 min-w-0">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-foreground break-words">{customer.name}</p>
                        <p className="text-sm text-foreground/70 break-all mt-0.5">{customer.email}</p>
                        <p className="text-xs text-foreground/50 mt-2">
                          {customer.totalOrders} orders ·{' '}
                          <span className="tabular-nums">{format(customer.totalSpent)}</span> spent
                        </p>
                      </div>
                      <CustomerStatusBadge customer={customer} />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCustomerClick(customer.id)}
                      className="touch-manipulation mt-3 w-full text-center text-sm font-semibold text-button hover:text-button-200 py-2 rounded-lg border border-foreground/10"
                    >
                      View details
                    </button>
                  </article>
                ))}
              </div>

              <div className={`hidden md:block ${adminGridWrapperClassName}`}>
                <div className={adminGridScrollClassName}>
                  <table className={`${adminGridTableClassName} min-w-[1200px] w-full`}>
                    <thead className={adminGridHeadClassName}>
                      <tr>
                        <th className={adminGridHeadCellClassName}>Name</th>
                        <th className={adminGridHeadCellClassName}>Email</th>
                        <th className={adminGridHeadCellClassName}>Role</th>
                        <th className={adminGridHeadCellClassName}>Provider</th>
                        <th className={adminGridHeadCellClassName}>Total Orders</th>
                        <th className={adminGridHeadCellClassName}>Total Spent</th>
                        <th className={adminGridHeadCellClassName}>Cancellations</th>
                        <th className={adminGridHeadCellClassName}>Status</th>
                        <th className={adminGridHeadCellClassName}>Actions</th>
                      </tr>
                    </thead>
                    <tbody className={adminGridBodyClassName}>
                      {customers.map((customer) => (
                        <tr key={customer.id} className={`group ${adminGridRowClassName}`}>
                          <td className={`${adminGridCellClassName} whitespace-nowrap`}>
                            <div className="text-sm font-semibold text-foreground group-hover:text-button transition-colors">
                              {customer.name}
                            </div>
                          </td>
                          <td className={`${adminGridCellClassName} whitespace-nowrap`}>
                            <div className="text-sm text-foreground/70 group-hover:text-foreground/90 transition-colors">
                              {customer.email}
                            </div>
                          </td>
                          <td className={`${adminGridCellClassName} whitespace-nowrap`}>
                            <span
                              className={`px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full ${
                                customer.role === 'Admin'
                                  ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                                  : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                              }`}
                            >
                              {customer.role}
                            </span>
                          </td>
                          <td className={`${adminGridCellClassName} whitespace-nowrap text-foreground/70`}>
                            {customer.provider || 'Email'}
                          </td>
                          <td className={`${adminGridCellClassName} whitespace-nowrap`}>
                            <span className="text-sm font-semibold text-foreground">{customer.totalOrders}</span>
                          </td>
                          <td className={`${adminGridCellClassName} whitespace-nowrap`}>
                            <span className="text-sm font-bold text-gold-400">{format(customer.totalSpent)}</span>
                          </td>
                          <td className={`${adminGridCellClassName} whitespace-nowrap`}>
                            <span
                              className={`text-sm font-semibold px-2 py-1 rounded-full ${
                                customer.cancellationCount > 0
                                  ? 'text-red-400 bg-red-500/20 border border-red-500/30'
                                  : 'text-foreground/70'
                              }`}
                            >
                              {customer.cancellationCount}
                            </span>
                          </td>
                          <td className={`${adminGridCellClassName} whitespace-nowrap`}>
                            <CustomerStatusBadge customer={customer} />
                          </td>
                          <td className={`${adminGridCellClassName} whitespace-nowrap`}>
                            <button
                              type="button"
                              onClick={() => handleCustomerClick(customer.id)}
                              className="text-button hover:text-button-200 font-semibold transition-colors"
                            >
                              View Details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        <Pagination
          page={pagination.page}
          pageSize={pagination.pageSize}
          totalCount={pagination.totalCount}
          totalPages={pagination.totalPages}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          itemLabel="customers"
        />

        {selectedCustomer && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-primary/95 backdrop-blur-xl rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-8 border-2 border-foreground/20 shadow-glass-lg">
              <div className="flex justify-between items-start mb-6">
                <h2 className="text-2xl font-bold text-foreground">Customer Details</h2>
                <button
                  type="button"
                  onClick={() => setSelectedCustomer(null)}
                  className="text-foreground/60 hover:text-foreground transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="space-y-5">
                <div className="bg-foreground/5 rounded-xl p-4 border border-foreground/10">
                  <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide mb-1">Name</p>
                  <p className="font-bold text-foreground">{selectedCustomer.name}</p>
                </div>
                <div className="bg-foreground/5 rounded-xl p-4 border border-foreground/10">
                  <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide mb-1">Email</p>
                  <p className="font-semibold text-foreground break-all">{selectedCustomer.email}</p>
                </div>
                <div className="bg-foreground/5 rounded-xl p-4 border border-foreground/10">
                  <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide mb-1">Role</p>
                  <p className="font-semibold text-foreground">{selectedCustomer.role}</p>
                </div>
                <div className="bg-foreground/5 rounded-xl p-4 border border-foreground/10">
                  <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide mb-1">Provider</p>
                  <p className="font-semibold text-foreground">{selectedCustomer.provider || 'Email'}</p>
                </div>
                <div className="bg-foreground/5 rounded-xl p-4 border border-foreground/10">
                  <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide mb-1">Total Orders</p>
                  <p className="font-bold text-2xl text-foreground">{selectedCustomer.totalOrders}</p>
                </div>
                <div className="bg-foreground/5 rounded-xl p-4 border border-foreground/10">
                  <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide mb-1">Total Spent</p>
                  <p className="font-bold text-2xl text-gold-400">{format(selectedCustomer.totalSpent)}</p>
                </div>
                <div className="bg-foreground/5 rounded-xl p-4 border border-foreground/10">
                  <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide mb-1">Cancellation Count</p>
                  <p
                    className={`font-semibold text-lg ${
                      selectedCustomer.cancellationCount > 0 ? 'text-red-400' : 'text-foreground'
                    }`}
                  >
                    {selectedCustomer.cancellationCount}
                  </p>
                </div>
                {selectedCustomer.orderBlockedUntil ? (
                  <div className="bg-red-500/20 backdrop-blur-sm rounded-xl p-4 border-2 border-red-500/30">
                    <p className="text-xs font-semibold text-red-400 uppercase tracking-wide mb-1">Blocked Until</p>
                    <p className="font-semibold text-red-300">
                      {new Date(selectedCustomer.orderBlockedUntil).toLocaleString()}
                    </p>
                  </div>
                ) : null}
                <div className="bg-foreground/5 rounded-xl p-4 border border-foreground/10">
                  <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide mb-1">Member Since</p>
                  <p className="font-semibold text-foreground">
                    {new Date(selectedCustomer.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <Link
                  href={`/admin/orders?search=${encodeURIComponent(selectedCustomer.email)}`}
                  className="touch-manipulation flex items-center justify-center gap-2 w-full bg-button text-button-text px-6 py-3 rounded-xl hover:bg-button-200 font-semibold text-center shadow-lg transition-all"
                >
                  View orders for this customer
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
