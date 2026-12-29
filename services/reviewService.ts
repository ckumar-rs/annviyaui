import apiClient from './apiClient';

export type ProductReview = {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  title?: string | null;
  body: string;
  createdAt: string;
  isVerifiedBuyer?: boolean;
  photoUrls?: string[];
};

export type ProductReviewSummary = {
  averageRating: number;
  count: number;
  reviews: ProductReview[];
};

export const reviewService = {
  list(productId: string, limit = 20) {
    return apiClient
      .get<ProductReviewSummary>(`/products/${productId}/reviews`, { params: { limit } })
      .then((r) => r.data);
  },

  create(
    productId: string,
    payload: {
      authorName: string;
      rating: number;
      body: string;
      title?: string;
      photoUrls?: string[];
    }
  ) {
    return apiClient
      .post<{ review?: ProductReview; message?: string }>(`/products/${productId}/reviews`, payload)
      .then((r) => r.data);
  },
};
