import apiClient from './apiClient';
import publicApiClient from './publicApiClient';
import type { AuthUser } from './authService';

export type SocialAuthConfig = {
  id: string;
  scope: string;
  tenantId?: string | null;
  provider: string;
  clientId: string;
  isActive: boolean;
  hasCredentials: boolean;
  createdAt: string;
  updatedAt?: string | null;
};

export type PublicAuthProviders = {
  googleEnabled: boolean;
  appleEnabled: boolean;
  googleClientId?: string | null;
  appleClientId?: string | null;
};

export type StoreSocialAuthSettings = {
  googleEntitled: boolean;
  appleEntitled: boolean;
  googleEnabled: boolean;
  appleEnabled: boolean;
  googleAvailable: boolean;
  appleAvailable: boolean;
  effectiveGoogleClientId?: string | null;
  effectiveAppleClientId?: string | null;
  tenantGoogle?: SocialAuthConfig | null;
  tenantApple?: SocialAuthConfig | null;
  platformGoogleConfigured: boolean;
  platformAppleConfigured: boolean;
};

export type AuthResponse = {
  token: string;
  user: AuthUser;
};

function mapPublic(raw: Record<string, unknown>): PublicAuthProviders {
  return {
    googleEnabled: Boolean(raw.googleEnabled ?? raw.GoogleEnabled),
    appleEnabled: Boolean(raw.appleEnabled ?? raw.AppleEnabled),
    googleClientId: (raw.googleClientId ?? raw.GoogleClientId ?? null) as string | null,
    appleClientId: (raw.appleClientId ?? raw.AppleClientId ?? null) as string | null,
  };
}

function mapConfig(raw: Record<string, unknown>): SocialAuthConfig {
  return {
    id: String(raw.id ?? raw.Id ?? ''),
    scope: String(raw.scope ?? raw.Scope ?? ''),
    tenantId: (raw.tenantId ?? raw.TenantId ?? null) as string | null,
    provider: String(raw.provider ?? raw.Provider ?? ''),
    clientId: String(raw.clientId ?? raw.ClientId ?? ''),
    isActive: Boolean(raw.isActive ?? raw.IsActive),
    hasCredentials: Boolean(raw.hasCredentials ?? raw.HasCredentials),
    createdAt: String(raw.createdAt ?? raw.CreatedAt ?? ''),
    updatedAt: (raw.updatedAt ?? raw.UpdatedAt ?? null) as string | null,
  };
}

function mapStoreSettings(raw: Record<string, unknown>): StoreSocialAuthSettings {
  const tg = (raw.tenantGoogle ?? raw.TenantGoogle) as Record<string, unknown> | null | undefined;
  const ta = (raw.tenantApple ?? raw.TenantApple) as Record<string, unknown> | null | undefined;
  return {
    googleEntitled: Boolean(raw.googleEntitled ?? raw.GoogleEntitled),
    appleEntitled: Boolean(raw.appleEntitled ?? raw.AppleEntitled),
    googleEnabled: Boolean(raw.googleEnabled ?? raw.GoogleEnabled),
    appleEnabled: Boolean(raw.appleEnabled ?? raw.AppleEnabled),
    googleAvailable: Boolean(raw.googleAvailable ?? raw.GoogleAvailable),
    appleAvailable: Boolean(raw.appleAvailable ?? raw.AppleAvailable),
    effectiveGoogleClientId: (raw.effectiveGoogleClientId ?? raw.EffectiveGoogleClientId ?? null) as string | null,
    effectiveAppleClientId: (raw.effectiveAppleClientId ?? raw.EffectiveAppleClientId ?? null) as string | null,
    tenantGoogle: tg ? mapConfig(tg) : null,
    tenantApple: ta ? mapConfig(ta) : null,
    platformGoogleConfigured: Boolean(raw.platformGoogleConfigured ?? raw.PlatformGoogleConfigured),
    platformAppleConfigured: Boolean(raw.platformAppleConfigured ?? raw.PlatformAppleConfigured),
  };
}

export const socialAuthService = {
  getPublicProviders: async (): Promise<PublicAuthProviders> => {
    const r = await publicApiClient.get('/store-settings/auth-providers');
    return mapPublic(r.data as Record<string, unknown>);
  },

  listPlatform: async (scope?: string, tenantId?: string): Promise<SocialAuthConfig[]> => {
    const r = await apiClient.get('/platform/social-auth', { params: { scope, tenantId } });
    const rows = Array.isArray(r.data) ? r.data : [];
    return rows.map((row: Record<string, unknown>) => mapConfig(row));
  },

  upsertPlatform: (payload: {
    id?: string;
    scope: string;
    tenantId?: string;
    provider: string;
    clientId: string;
    clientSecret?: string;
    teamId?: string;
    keyId?: string;
    privateKey?: string;
    isActive: boolean;
  }) => apiClient.put('/platform/social-auth', payload).then((r) => mapConfig(r.data as Record<string, unknown>)),

  deletePlatform: (id: string) => apiClient.delete(`/platform/social-auth/${id}`).then((r) => r.data),

  getStoreSettings: async (): Promise<StoreSocialAuthSettings> => {
    const r = await apiClient.get('/store-settings/social-auth');
    return mapStoreSettings(r.data as Record<string, unknown>);
  },

  updateStoreFlags: async (payload: { googleEnabled: boolean; appleEnabled: boolean }) => {
    const r = await apiClient.put('/store-settings/social-auth', payload);
    return mapStoreSettings(r.data as Record<string, unknown>);
  },

  upsertTenantConfig: (payload: {
    provider: string;
    clientId: string;
    clientSecret?: string;
    teamId?: string;
    keyId?: string;
    privateKey?: string;
    isActive: boolean;
  }) =>
    apiClient
      .put('/store-settings/social-auth/config', { ...payload, scope: 'tenant' })
      .then((r) => mapConfig(r.data as Record<string, unknown>)),

  deleteTenantConfig: (id: string) =>
    apiClient.delete(`/store-settings/social-auth/config/${id}`).then((r) => r.data),

  loginWithGoogle: async (idToken: string): Promise<AuthResponse> => {
    const r = await apiClient.post('/auth/social/google', { idToken });
    return normalizeAuthResponse(r.data as Record<string, unknown>);
  },

  loginWithApple: async (idToken: string): Promise<AuthResponse> => {
    const r = await apiClient.post('/auth/social/apple', { idToken });
    return normalizeAuthResponse(r.data as Record<string, unknown>);
  },
};

function normalizeAuthResponse(raw: Record<string, unknown>): AuthResponse {
  const userRaw = (raw.user ?? raw.User ?? {}) as Record<string, unknown>;
  const roleRaw = String(userRaw.role ?? userRaw.Role ?? 'customer').toLowerCase();
  const user: AuthUser = {
    id: String(userRaw.id ?? userRaw.Id ?? ''),
    email: String(userRaw.email ?? userRaw.Email ?? ''),
    name: String(userRaw.name ?? userRaw.Name ?? ''),
    role: roleRaw === 'admin' ? 'admin' : 'customer',
    canManageStore: Boolean(userRaw.canManageStore ?? userRaw.CanManageStore),
    canManagePlatform: Boolean(userRaw.canManagePlatform ?? userRaw.CanManagePlatform),
  };
  return {
    token: String(raw.token ?? raw.Token ?? ''),
    user,
  };
}
