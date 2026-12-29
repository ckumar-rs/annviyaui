import apiClient from './apiClient';
import { tokenStorage } from './tokenStorage';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'customer' | 'admin';
  canManageStore?: boolean;
  canManagePlatform?: boolean;
  membershipRole?: string | null;
  tenantId?: string | null;
  storeId?: string | null;
  tenantName?: string | null;
  storeName?: string | null;
}

export type TenantMembership = {
  tenantId: string;
  storeId: string;
  role: string;
  tenantName?: string | null;
  storeName?: string | null;
  tenantSlug?: string | null;
  storeSlug?: string | null;
};

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

export const authService = {
  async login(email: string, password: string): Promise<LoginResponse> {
    const response = await apiClient.post<LoginResponse>('/auth/login', {
      email,
      password,
    });
    return response.data;
  },

  async register(
    email: string,
    password: string,
    name: string,
    captchaToken?: string | null,
    referralCode?: string | null
  ): Promise<LoginResponse> {
    const response = await apiClient.post<LoginResponse>('/auth/register', {
      email,
      password,
      name,
      captchaToken,
      referralCode: referralCode || undefined,
    });
    return response.data;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  },

  /** Returns null when logged out — does not call /auth/me without a stored access token. */
  async getCurrentUser(): Promise<LoginResponse['user'] | null> {
    const token = tokenStorage.get();
    if (!token?.trim()) {
      return null;
    }

    try {
      const response = await apiClient.get<LoginResponse['user']>('/auth/me');
      return response.data;
    } catch {
      tokenStorage.clear();
      return null;
    }
  },

  /** After OAuth redirect: refresh cookie → access token, then load profile. */
  async bootstrapSession(): Promise<LoginResponse['user'] | null> {
    const existing = await this.getCurrentUser();
    if (existing) {
      return existing;
    }

    try {
      const refreshRes = await apiClient.post<{ token: string }>('/auth/refresh');
      if (refreshRes.data?.token) {
        tokenStorage.set(refreshRes.data.token);
      }
      return await this.getCurrentUser();
    } catch {
      tokenStorage.clear();
      return null;
    }
  },

  async requestPasswordReset(email: string): Promise<void> {
    await apiClient.post('/auth/password-reset/request', { email });
  },

  async resetPassword(token: string, newPassword: string): Promise<void> {
    await apiClient.post('/auth/password-reset/verify', {
      token,
      newPassword,
    });
  },

  async updateProfile(name?: string, email?: string) {
    const response = await apiClient.put<LoginResponse['user']>('/auth/profile', {
      name,
      email,
    });
    return response.data;
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await apiClient.put('/auth/password', {
      currentPassword,
      newPassword,
    });
  },

  listMemberships: () =>
    apiClient.get<TenantMembership[]>('/auth/memberships').then((r) => r.data),

  async switchTenant(tenantId: string): Promise<LoginResponse> {
    const response = await apiClient.post<LoginResponse>('/auth/switch-tenant', { tenantId });
    if (response.data.token) {
      tokenStorage.set(response.data.token);
    }
    return response.data;
  },

  async acceptInvite(token: string): Promise<LoginResponse> {
    const response = await apiClient.post<LoginResponse>('/auth/accept-invite', { token });
    if (response.data.token) {
      tokenStorage.set(response.data.token);
    }
    return response.data;
  },
};

