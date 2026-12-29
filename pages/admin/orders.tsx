import { useEffect, useRef, useState } from 'react';
import { useDebouncedValue } from '@/lib/useDebouncedValue';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminBtn, AdminPage, AdminPageHeader, AdminPanel } from '@/components/admin/ui';
import { ArrowLeft, Download } from '@/components/platform/icons';
import { useAuth } from '@/context/AuthContext';
import { canManageStore, canManagePlatform } from '@/lib/storeAccess';
import { OrderList } from '@/components/OrderList';
import { orderService, Order } from '@/services/orderService';
import { notificationService } from '@/services/notificationService';
import { AdminListSkeleton } from '@/components/skeletons/AppSkeletons';
import { Pagination } from '@/components/Pagination';
import apiClient from '@/services/apiClient';
import { adminInputClassName, adminSelectClassName, adminSelectOptionProps } from '@/lib/adminFormStyles';
import { adminDashboardHref, getAdminReturnTab, getAdminBackLabel } from '@/lib/adminDashboard';
import { mapsLink } from '@/lib/checkoutLocation';
import { haversineKm } from '@/lib/geoDistance';
import { useCurrency } from '@/context/CurrencyContext';

const OrderLocationMap = dynamic(() => import('@/components/admin/OrderLocationMap'), { ssr: false });

function orderLocationMismatch(order: AdminOrder): boolean {
  const raw = order.locationMismatchFlag ?? (order as { LocationMismatchFlag?: boolean }).LocationMismatchFlag;
  return Boolean(raw);
}

function orderLocationDistanceKm(order: AdminOrder): number | null {
  const raw =
    order.locationDistanceKm ?? (order as { LocationDistanceKm?: number }).LocationDistanceKm;
  if (raw != null && !Number.isNaN(Number(raw))) {
    return Number(raw);
  }
  if (
    order.shippingLatitude != null &&
    order.shippingLongitude != null &&
    order.checkoutLatitude != null &&
    order.checkoutLongitude != null
  ) {
    return haversineKm(
      order.shippingLatitude,
      order.shippingLongitude,
      order.checkoutLatitude,
      order.checkoutLongitude
    );
  }
  return null;
}

interface AdminOrder {
  id: string;
  orderCode?: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  guestEmail?: string;
  guestName?: string;
  totalAmount: number;
  status: string;
  couponCode?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  paymentMethod?: string;
  notes?: string;
  cancellationReason?: string;
  shippingAddress?: string;
  shippingLatitude?: number;
  shippingLongitude?: number;
  checkoutLatitude?: number;
  checkoutLongitude?: number;
  locationDistanceKm?: number;
  locationMismatchFlag?: boolean;
  createdAt: string;
  updatedAt?: string;
  orderItems?: Array<{
    productId?: string;
    imageUrl?: string;
    productName: string;
    productSku?: string;
    quantity: number;
    price: number;
    selectedColor?: string;
    selectedSize?: number;
    customNumber?: string;
    writingColor?: string;
  }>;
}

export default function AdminOrders() {
  const { format } = useCurrency();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const dashboardReturnTab = getAdminReturnTab('orders');
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const initialLoadDone = useRef(false);
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebouncedValue(searchInput, 350);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [filters, setFilters] = useState({
    status: '',
    startDate: '',
    endDate: '',
  });
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 10,
    totalCount: 0,
    totalPages: 0,
  });

  // Initialize filters from query parameters and fetch orders
  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !canManageStore(user)) {
      router.replace(isAuthenticated ? '/' : '/login?redirect=' + encodeURIComponent(router.asPath));
      return;
    }

    // Wait for router to be ready before accessing query params
    if (!router.isReady) {
      return;
    }

    const statusFromQuery = (router.query.status as string) || '';
    const searchFromQuery = (router.query.search as string) || '';

    setFilters(prev => {
      if (prev.status !== statusFromQuery) {
        return { ...prev, status: statusFromQuery };
      }
      return prev;
    });

    if (searchFromQuery && searchInput !== searchFromQuery) {
      setSearchInput(searchFromQuery);
    }
    
    // Reset to page 1 when status filter changes
    if (statusFromQuery) {
      setPagination(prev => ({ ...prev, page: 1 }));
    }
  }, [authLoading, router.isReady, router.query.status, router.query.search, isAuthenticated, user, router, searchInput]);

  // Fetch orders when filters, pagination, or query parameters change
  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !canManageStore(user)) {
      return;
    }

    // Wait for router to be ready before fetching
    if (!router.isReady) {
      return;
    }

    fetchOrders();
  }, [
    authLoading,
    isAuthenticated,
    user,
    router.isReady,
    router.query.status,
    filters.status,
    filters.startDate,
    filters.endDate,
    debouncedSearch,
    pagination.page,
    pagination.pageSize,
  ]);

  const handlePageSizeChange = (pageSize: number) => {
    setPagination((prev) => ({ ...prev, page: 1, pageSize }));
  };

  const fetchOrders = async () => {
    try {
      if (!initialLoadDone.current) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      const params: any = {
        page: pagination.page,
        pageSize: pagination.pageSize,
      };
      
      // Use query parameter if available, otherwise use filter state
      const statusToUse = (router.query.status as string) || filters.status;
      if (statusToUse && statusToUse.trim()) {
        params.status = statusToUse.trim();
      }
      
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
      const searchTerm = debouncedSearch.trim();
      if (searchTerm) params.search = searchTerm;

      const response = await apiClient.get<{
        orders?: AdminOrder[];
        Orders?: AdminOrder[];
        totalCount?: number;
        TotalCount?: number;
        page?: number;
        Page?: number;
        pageSize?: number;
        PageSize?: number;
        totalPages?: number;
        TotalPages?: number;
      }>('/admin/orders', { params });
      
      // Handle both camelCase and PascalCase response formats
      const data = response.data as any;
      const ordersList = data.orders || data.Orders || [];
      const totalCount = data.totalCount || data.TotalCount || 0;
      const totalPages = data.totalPages || data.TotalPages || 0;
      
      setOrders(ordersList);
      setPagination((prev) => ({
        ...prev,
        totalCount,
        totalPages: totalPages || Math.max(1, Math.ceil(totalCount / prev.pageSize)),
      }));
    } catch (error) {
      notificationService.error('Failed to load orders');
    } finally {
      setLoading(false);
      setRefreshing(false);
      initialLoadDone.current = true;
    }
  };

  const handleStatusUpdate = async (orderId: string, status: string) => {
    try {
      await apiClient.put(`/admin/orders/${orderId}/status`, { status });
      notificationService.success('Order status updated successfully');
      fetchOrders();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Failed to update order status';
      notificationService.error(errorMessage);
      console.error('Status update error:', error);
    }
  };

  const handleExportCSV = () => {
    // Escape CSV values to handle commas and quotes
    const escapeCSV = (value: any): string => {
      if (value === null || value === undefined) return '';
      const str = String(value);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    // Main order headers
    const headers = [
      'Order Code',
      'Order ID',
      'Customer Name',
      'Customer Email',
      'Guest Email',
      'Total Amount',
      'Status',
      'Payment Method',
      'Coupon Code',
      'Shipping Address',
      'Tracking Number',
      'Tracking URL',
      'Notes',
      'Cancellation Reason',
      'Created At',
      'Updated At',
      'Order Items (Product Name, SKU, Quantity, Price)'
    ];

    const rows = orders.map((order: any) => {
      // Format order items as a readable string
      const itemsStr = order.orderItems && order.orderItems.length > 0
        ? order.orderItems.map((item: any) => {
            const extras = [
              item.selectedColor ? `Color: ${item.selectedColor}` : null,
              item.selectedSize != null ? `Size: ${item.selectedSize}` : null,
              item.customNumber ? `Number: ${item.customNumber}` : null,
              item.writingColor ? `Writing: ${item.writingColor}` : null,
            ].filter(Boolean).join(', ');
            return `${item.productName || 'N/A'} (SKU: ${item.productSku || 'N/A'}) - Qty: ${item.quantity} - Price: ${format(item.price)}${extras ? ` [${extras}]` : ''}`;
          }).join('; ')
        : 'No items';

      return [
        escapeCSV(order.orderCode || order.id.slice(0, 8)),
        escapeCSV(order.id),
        escapeCSV(order.userName || order.guestName || 'Guest'),
        escapeCSV(order.userEmail || ''),
        escapeCSV(order.guestEmail || ''),
        escapeCSV(format(order.totalAmount)),
        escapeCSV(order.status),
        escapeCSV(order.paymentMethod || 'N/A'),
        escapeCSV(order.couponCode || ''),
        escapeCSV(order.shippingAddress || ''),
        escapeCSV(order.trackingNumber || ''),
        escapeCSV(order.trackingUrl || ''),
        escapeCSV(order.notes || ''),
        escapeCSV(order.cancellationReason || ''),
        escapeCSV(new Date(order.createdAt).toLocaleString()),
        escapeCSV(order.updatedAt ? new Date(order.updatedAt).toLocaleString() : ''),
        escapeCSV(itemsStr)
      ];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orders-export-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    notificationService.success('Orders exported to CSV with complete information');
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
      <AdminPage wide>
        <AdminPageHeader
          breadcrumb={
            <Link
              href={adminDashboardHref(dashboardReturnTab)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground/50 hover:text-foreground touch-manipulation"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
              {getAdminBackLabel(dashboardReturnTab)}
            </Link>
          }
          title="Orders"
          description="Search, filter, fulfill, and export store orders."
          actions={
            <AdminBtn onClick={handleExportCSV}>
              <Download className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
              Export CSV
            </AdminBtn>
          }
        />

        <AdminPanel className="mb-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="md:col-span-2 lg:col-span-2">
              <label className="block text-sm font-semibold text-foreground mb-2">Search</label>
              <input
                type="search"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setPagination((prev) => ({ ...prev, page: 1 }));
                }}
                placeholder="Order code, email, or customer name…"
                className={adminInputClassName}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Status
              </label>
              <select
                value={filters.status}
                onChange={(e) => {
                  setFilters({ ...filters, status: e.target.value });
                  setPagination((prev) => ({ ...prev, page: 1 }));
                }}
                className={adminSelectClassName}
              >
                <option value="" {...adminSelectOptionProps}>All Statuses</option>
                <option value="Pending" {...adminSelectOptionProps}>Pending</option>
                <option value="Paid" {...adminSelectOptionProps}>Paid</option>
                <option value="Packed" {...adminSelectOptionProps}>Packed</option>
                <option value="Processing" {...adminSelectOptionProps}>Processing</option>
                <option value="Shipped" {...adminSelectOptionProps}>Shipped</option>
                <option value="Delivered" {...adminSelectOptionProps}>Delivered</option>
                <option value="Cancelled" {...adminSelectOptionProps}>Cancelled</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Start Date
              </label>
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => {
                  setFilters({ ...filters, startDate: e.target.value });
                  setPagination({ ...pagination, page: 1 });
                }}
                className={adminInputClassName}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                End Date
              </label>
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => {
                  setFilters({ ...filters, endDate: e.target.value });
                  setPagination({ ...pagination, page: 1 });
                }}
                className={adminInputClassName}
              />
            </div>
          </div>
        </AdminPanel>

        <div className={refreshing ? 'opacity-60 pointer-events-none' : ''}>
        <OrderList
          orders={orders}
          onOrderClick={(orderId) => {
            const order = orders.find((o) => o.id === orderId);
            setSelectedOrder(order || null);
          }}
          showActions={true}
          onStatusUpdate={handleStatusUpdate}
        />

        <Pagination
          page={pagination.page}
          pageSize={pagination.pageSize}
          totalCount={pagination.totalCount}
          totalPages={pagination.totalPages}
          onPageChange={(page) => setPagination((prev) => ({ ...prev, page }))}
          onPageSizeChange={handlePageSizeChange}
          itemLabel="orders"
        />
        </div>

        {/* Order Detail Modal */}
        {selectedOrder && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-primary/95 backdrop-blur-xl rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-8 border-2 border-foreground/20 shadow-glass-lg">
              <div className="flex justify-between items-start mb-6">
                <h2 className="text-2xl font-bold text-foreground">
                  Order #{selectedOrder.orderCode || selectedOrder.id.slice(0, 8)}
                </h2>
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="text-foreground/60 hover:text-foreground transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
              <div className="space-y-5">
                <div className="bg-foreground/5 rounded-xl p-4 border border-foreground/10">
                  <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide mb-1">Order Code</p>
                  <p className="font-bold text-foreground">{selectedOrder.orderCode || selectedOrder.id.slice(0, 8)}</p>
                </div>
                <div className="bg-foreground/5 rounded-xl p-4 border border-foreground/10">
                  <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide mb-1">Customer Name</p>
                  <p className="font-semibold text-foreground">
                    {selectedOrder.userName || selectedOrder.guestName || 'Guest'}
                  </p>
                </div>
                <div className="bg-foreground/5 rounded-xl p-4 border border-foreground/10">
                  <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide mb-1">Customer Email</p>
                  <p className="font-semibold text-foreground">{selectedOrder.userEmail || selectedOrder.guestEmail || 'N/A'}</p>
                </div>
                <div className="bg-foreground/5 rounded-xl p-4 border border-foreground/10">
                  <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide mb-1">Total Amount</p>
                  <p className="font-bold text-2xl text-gold-400">{format(selectedOrder.totalAmount)}</p>
                </div>
                <div className="bg-foreground/5 rounded-xl p-4 border border-foreground/10">
                  <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide mb-1">Status</p>
                  <p className="font-semibold text-foreground">{selectedOrder.status}</p>
                </div>
                <div className="bg-foreground/5 rounded-xl p-4 border border-foreground/10">
                  <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide mb-1">Payment Method</p>
                  <p className="font-semibold text-foreground">{selectedOrder.paymentMethod || 'N/A'}</p>
                </div>
                {selectedOrder.couponCode && (
                  <div className="bg-foreground/5 rounded-xl p-4 border border-foreground/10">
                    <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide mb-1">Coupon Code</p>
                    <p className="font-semibold text-gold-400">{selectedOrder.couponCode}</p>
                  </div>
                )}
                {selectedOrder.shippingAddress && (
                  <div className="bg-foreground/5 rounded-xl p-4 border border-foreground/10">
                    <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide mb-1">Shipping Address</p>
                    <p className="font-semibold text-foreground">{selectedOrder.shippingAddress}</p>
                  </div>
                )}
                {(selectedOrder.shippingLatitude != null && selectedOrder.shippingLongitude != null) ||
                (selectedOrder.checkoutLatitude != null && selectedOrder.checkoutLongitude != null) ? (
                  <div className="bg-foreground/5 rounded-xl p-4 border border-foreground/10 md:col-span-2 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide">Order location</p>
                      {orderLocationMismatch(selectedOrder) && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-500/40 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
                          Location mismatch
                        </span>
                      )}
                    </div>
                    {orderLocationMismatch(selectedOrder) && (
                      <p className="text-sm text-amber-100/90 bg-amber-500/10 border border-amber-500/25 rounded-lg px-3 py-2">
                        Checkout device location is far from the geocoded shipping address. Review before fulfilling
                        high-value or international orders.
                      </p>
                    )}
                    {(() => {
                      const distanceKm = orderLocationDistanceKm(selectedOrder);
                      if (distanceKm == null) return null;
                      return (
                        <p className="text-sm text-foreground/80">
                          Distance ship-to ↔ checkout:{' '}
                          <span className="font-semibold tabular-nums">{distanceKm.toFixed(1)} km</span>
                        </p>
                      );
                    })()}
                    <OrderLocationMap
                      shipping={
                        selectedOrder.shippingLatitude != null && selectedOrder.shippingLongitude != null
                          ? {
                              lat: selectedOrder.shippingLatitude,
                              lng: selectedOrder.shippingLongitude,
                              label: 'Ship-to (geocoded address)',
                            }
                          : null
                      }
                      checkout={
                        selectedOrder.checkoutLatitude != null && selectedOrder.checkoutLongitude != null
                          ? {
                              lat: selectedOrder.checkoutLatitude,
                              lng: selectedOrder.checkoutLongitude,
                              label: 'Checkout (device)',
                            }
                          : null
                      }
                    />
                    <ul className="space-y-2 text-sm">
                      {selectedOrder.shippingLatitude != null && selectedOrder.shippingLongitude != null && (
                        <li>
                          <span className="text-foreground/70">Ship-to (geocoded address): </span>
                          <a
                            href={mapsLink(selectedOrder.shippingLatitude, selectedOrder.shippingLongitude)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-button hover:underline font-medium"
                          >
                            {selectedOrder.shippingLatitude.toFixed(5)}, {selectedOrder.shippingLongitude.toFixed(5)}
                          </a>
                        </li>
                      )}
                      {selectedOrder.checkoutLatitude != null && selectedOrder.checkoutLongitude != null && (
                        <li>
                          <span className="text-foreground/70">Checkout started from (device): </span>
                          <a
                            href={mapsLink(selectedOrder.checkoutLatitude, selectedOrder.checkoutLongitude)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-button hover:underline font-medium"
                          >
                            {selectedOrder.checkoutLatitude.toFixed(5)}, {selectedOrder.checkoutLongitude.toFixed(5)}
                          </a>
                        </li>
                      )}
                    </ul>
                  </div>
                ) : null}
                {selectedOrder.trackingNumber && (
                  <div className="bg-foreground/5 rounded-xl p-4 border border-foreground/10">
                    <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide mb-1">Tracking Number</p>
                    <p className="font-semibold text-foreground">{selectedOrder.trackingNumber}</p>
                  </div>
                )}
                    {selectedOrder.notes && (
                      <div className="bg-foreground/5 rounded-xl p-4 border border-foreground/10">
                        <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide mb-1">Notes</p>
                        <p className="font-semibold text-foreground">{selectedOrder.notes}</p>
                      </div>
                    )}
                    {selectedOrder.cancellationReason && (
                      <div className="bg-red-500/20 backdrop-blur-sm rounded-xl p-4 border-2 border-red-500/30">
                        <p className="text-xs font-semibold text-red-400 uppercase tracking-wide mb-1">Cancellation Reason</p>
                        <p className="font-semibold text-red-300">{selectedOrder.cancellationReason}</p>
                      </div>
                    )}
                    <div className="flex gap-3 pt-4 border-t border-foreground/10">
                      <a
                        href={`${process.env.NEXT_PUBLIC_API_URL || ''}/api/admin/orders/${selectedOrder.id}/invoice`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 bg-button text-button-text px-6 py-3 rounded-xl hover:bg-button-200 font-semibold text-center flex items-center justify-center gap-2 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        Download Invoice
                      </a>
                    </div>
                <div className="bg-foreground/5 rounded-xl p-4 border border-foreground/10">
                  <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide mb-1">Created At</p>
                  <p className="font-semibold text-foreground">
                    {new Date(selectedOrder.createdAt).toLocaleString()}
                  </p>
                </div>
                {selectedOrder.updatedAt && (
                  <div className="bg-foreground/5 rounded-xl p-4 border border-foreground/10">
                    <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide mb-1">Updated At</p>
                    <p className="font-semibold text-foreground">
                      {new Date(selectedOrder.updatedAt).toLocaleString()}
                    </p>
                  </div>
                )}
                {selectedOrder.orderItems && selectedOrder.orderItems.length > 0 && (
                  <div className="bg-foreground/5 rounded-xl p-4 border border-foreground/10">
                    <p className="text-xs font-semibold text-foreground/60 uppercase tracking-wide mb-3">Order Items</p>
                    <div className="space-y-3">
                      {selectedOrder.orderItems.map((item, index) => (
                        <div key={index} className="flex justify-between items-center pb-3 border-b border-foreground/10 last:border-0 last:pb-0">
                          <div>
                            <span className="font-semibold text-foreground">{item.productName}</span>
                            <span className="text-xs text-foreground/60 ml-2">(SKU: {item.productSku})</span>
                            <span className="block text-sm text-foreground/70 mt-1">Qty: {item.quantity} × {format(item.price)}</span>
                            {item.selectedColor && (
                              <span className="block text-xs text-foreground/60">Color: {item.selectedColor}</span>
                            )}
                            {item.selectedSize != null && (
                              <span className="block text-xs text-foreground/60">Size: {item.selectedSize}</span>
                            )}
                            {item.customNumber && (
                              <span className="block text-xs text-foreground/60">Number: {item.customNumber}</span>
                            )}
                            {item.writingColor && (
                              <span className="block text-xs text-foreground/60">Writing: {item.writingColor}</span>
                            )}
                          </div>
                          <span className="font-bold text-gold-400">{format(item.price * item.quantity)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </AdminPage>
    </AdminShell>
  );
}

