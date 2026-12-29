import apiClient from './apiClient';

export interface StoreCategory {
  id: string;
  parentId?: string | null;
  name: string;
  isEnabled: boolean;
  sortOrder: number;
  productCount: number;
  children?: StoreCategory[];
}

export const categoryService = {
  async getPublic(): Promise<StoreCategory[]> {
    const response = await apiClient.get<StoreCategory[]>('/categories');
    return Array.isArray(response.data) ? response.data : [];
  },

  async getAdmin(): Promise<StoreCategory[]> {
    const response = await apiClient.get<StoreCategory[]>('/categories/admin');
    return Array.isArray(response.data) ? response.data : [];
  },

  async setEnabled(id: string, isEnabled: boolean): Promise<StoreCategory> {
    const response = await apiClient.put<StoreCategory>(`/categories/${id}`, { isEnabled });
    return response.data;
  },
};
