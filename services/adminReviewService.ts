import apiClient from './apiClient';

export type AdminReview = {
  id: string;
  productId: string;
  productName?: string | null;
  authorName: string;
  rating: number;
  title?: string | null;
  body: string;
  createdAt: string;
  isPublished: boolean;
};

export const adminReviewService = {
  async list(status: 'pending' | 'published' | 'all' = 'pending', limit = 100): Promise<AdminReview[]> {
    const { data } = await apiClient.get<AdminReview[]>('/admin/reviews', {
      params: { status, limit },
    });
    return Array.isArray(data) ? data : [];
  },

  async setPublished(id: string, isPublished: boolean): Promise<void> {
    await apiClient.put(`/admin/reviews/${id}/publish`, { isPublished });
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/admin/reviews/${id}`);
  },
};
