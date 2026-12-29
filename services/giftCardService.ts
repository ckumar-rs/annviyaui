import apiClient from './apiClient';

export type GiftCard = {
  id: string;
  code: string;
  initialBalance: number;
  balance: number;
  currency: string;
  status: string;
  recipientEmail?: string;
  recipientUserId?: string;
  expiresAt?: string;
  note?: string;
  createdAt: string;
};

export type GiftCardLedgerEntry = {
  id: string;
  entryType: string;
  amount: number;
  balanceAfter: number;
  orderId?: string;
  note?: string;
  createdAt: string;
};

export type GiftCardPreview = {
  code: string;
  balance: number;
  applicableAmount: number;
  currency: string;
  status: string;
};

export const giftCardService = {
  list: (take = 100) =>
    apiClient.get<GiftCard[]>('/gift-cards', { params: { take } }).then((r) => r.data),

  issue: (payload: {
    amount: number;
    currency?: string;
    recipientEmail?: string;
    recipientUserId?: string;
    expiresAt?: string;
    note?: string;
    code?: string;
  }) => apiClient.post<GiftCard>('/gift-cards', payload).then((r) => r.data),

  ledger: (id: string) =>
    apiClient.get<GiftCardLedgerEntry[]>(`/gift-cards/${id}/ledger`).then((r) => r.data),

  adjust: (id: string, amount: number, note?: string) =>
    apiClient
      .post<GiftCard>(`/gift-cards/${id}/adjust`, { amount, note })
      .then((r) => r.data),

  setStatus: (id: string, status: string) =>
    apiClient.post<GiftCard>(`/gift-cards/${id}/status`, { status }).then((r) => r.data),

  preview: (code: string, orderTotal: number) =>
    apiClient
      .post<GiftCardPreview>('/gift-cards/preview', { code, orderTotal })
      .then((r) => r.data),

  myStoreCredit: () =>
    apiClient
      .get<{ balance: number; currency: string }>('/gift-cards/store-credit/me')
      .then((r) => r.data),

  lookup: (code: string) =>
    apiClient
      .post<{
        maskedCode: string;
        balance: number;
        currency: string;
        status: string;
        expiresAt?: string;
      }>('/gift-cards/lookup', { code })
      .then((r) => r.data),

  startPurchaseCheckout: (payload: {
    amount: number;
    currency?: string;
    recipientEmail?: string;
    purchaserEmail?: string;
    note?: string;
    successUrl?: string;
    cancelUrl?: string;
  }) =>
    apiClient
      .post<{ purchaseId: string; sessionId: string; url: string }>(
        '/gift-cards/purchase/checkout',
        payload
      )
      .then((r) => r.data),

  resolvePurchase: (sessionId: string) =>
    apiClient
      .get<{
        purchaseId: string;
        status: string;
        amount: number;
        currency: string;
        code?: string;
        balance?: number;
        recipientEmail?: string;
      }>('/gift-cards/purchase/resolve', { params: { sessionId } })
      .then((r) => r.data),
};
