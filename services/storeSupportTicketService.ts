import apiClient from './apiClient';

export type StoreSupportTicket = {
  id: string;
  name: string;
  email: string;
  subject: string;
  body: string;
  status: string;
  priority: string;
  orderCode?: string;
  source: string;
  adminNote?: string;
  userId?: string;
  createdAt: string;
  updatedAt?: string;
};

export const storeSupportTicketService = {
  create: (payload: {
    name: string;
    email: string;
    subject: string;
    message: string;
    orderCode?: string;
    source?: string;
    captchaToken?: string;
  }) =>
    apiClient
      .post<{ message: string; ticketId: string }>('/store-support-tickets', payload)
      .then((r) => r.data),

  list: (params?: { status?: string; page?: number; pageSize?: number }) =>
    apiClient
      .get<{ tickets: StoreSupportTicket[]; totalCount: number; page: number; pageSize: number }>(
        '/store-support-tickets',
        { params }
      )
      .then((r) => r.data),

  openCount: () =>
    apiClient.get<{ count: number }>('/store-support-tickets/open-count').then((r) => r.data),

  get: (id: string) =>
    apiClient.get<StoreSupportTicket>(`/store-support-tickets/${id}`).then((r) => r.data),

  update: (
    id: string,
    payload: { status?: string; priority?: string; adminNote?: string }
  ) =>
    apiClient
      .put<StoreSupportTicket>(`/store-support-tickets/${id}`, payload)
      .then((r) => r.data),
};
