import apiClient from './apiClient';

export type OrderReturnItem = {
  id: string;
  orderItemId: string;
  productId: string;
  productName: string;
  sku?: string | null;
  barcode?: string | null;
  quantity: number;
  receivedQuantity: number;
  unitPrice: number;
  selectedColor?: string | null;
  selectedSize?: string | null;
  restock: boolean;
};

export type OrderReturn = {
  id: string;
  returnCode?: string | null;
  orderId: string;
  orderCode?: string;
  userId?: string | null;
  reason: string;
  notes?: string;
  status: string;
  adminNote?: string;
  refundAmount?: number | null;
  receivedAt?: string | null;
  refundedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  items?: OrderReturnItem[];
};

export type ReturnScanMatch = {
  productId: string;
  productName: string;
  sku?: string | null;
  barcode?: string | null;
  color?: string | null;
  size?: string | null;
  returnItemId?: string | null;
};

export const RETURN_FLOW = ['Requested', 'Approved', 'Received', 'Refunded'] as const;

export const returnService = {
  request: (
    orderId: string,
    reason: string,
    notes?: string,
    items?: { orderItemId: string; quantity: number }[]
  ) =>
    apiClient
      .post<OrderReturn>(`/orders/${orderId}/returns`, { reason, notes, items })
      .then((r) => r.data),

  listForOrder: (orderId: string) =>
    apiClient.get<OrderReturn[]>(`/orders/${orderId}/returns`).then((r) => r.data),

  mine: () => apiClient.get<OrderReturn[]>('/returns/me').then((r) => r.data),

  cancel: (id: string) => apiClient.post<OrderReturn>(`/returns/${id}/cancel`).then((r) => r.data),

  adminList: (take = 100) =>
    apiClient.get<OrderReturn[]>('/admin/returns', { params: { take } }).then((r) => r.data),

  setStatus: (
    id: string,
    status: string,
    adminNote?: string,
    items?: { id: string; receivedQuantity: number; restock: boolean }[]
  ) =>
    apiClient
      .post<OrderReturn>(`/admin/returns/${id}/status`, { status, adminNote, items })
      .then((r) => r.data),

  scan: (id: string, code: string) =>
    apiClient
      .get<ReturnScanMatch>(`/admin/returns/${id}/scan`, { params: { code } })
      .then((r) => r.data),
};
