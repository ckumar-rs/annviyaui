import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { SEO } from '@/components/SEO';
import { useAuth } from '@/context/AuthContext';
import { notificationService } from '@/services/notificationService';
import { canManagePlatform } from '@/lib/storeAccess';
import { setAuthSurface, clearAuthSurface } from '@/lib/authSurface';
import { clearImpersonation } from '@/lib/tenantAdminSession';
import { Theme } from '@astryxdesign/core/theme';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Button } from '@astryxdesign/core/Button';
import { VStack } from '@astryxdesign/core/VStack';
import { themes, defaultThemeSlug } from '../../astryx-themes';

/**
 * Platform operator sign-in — separate from storefront / store-admin /login.
 * No cross-links into merchant admin from this page.
 */
export default function PlatformLoginPage() {
  const { login, user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading || !user) return;
    if (!canManagePlatform(user)) {
      clearAuthSurface();
      clearImpersonation();
      router.replace('/');
      return;
    }
    setAuthSurface('platform');
    clearImpersonation();
    router.replace('/platform');
  }, [user, authLoading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      notificationService.error('Enter email and password');
      return;
    }
    setLoading(true);
    setAuthError(null);
    try {
      clearImpersonation();
      await login(email.trim().toLowerCase(), password);
      setAuthSurface('platform');
      notificationService.success('Signed in to platform');
    } catch (error) {
      const errorMessage =
        (error as Error & { userMessage?: string }).userMessage ||
        'Login failed. Check your credentials.';
      setAuthError(errorMessage);
      notificationService.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Theme theme={themes[defaultThemeSlug]} mode="dark">
      <SEO title="Platform sign-in - Tillwise" noindex nofollow />
      <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 py-10 sm:py-12 overflow-x-hidden">
        <Card padding={6} elevation="high" width="100%" maxWidth={448}>
          <VStack gap={5}>
            <VStack gap={1} className="text-center min-w-0">
              <Text type="supporting" as="p" display="block">
                Tillwise · Platform console
              </Text>
              <Heading level={1}>Operator sign-in</Heading>
              <Text type="supporting" as="p" display="block">
                Operator sign-in only. Store owners use the storefront login.
              </Text>
            </VStack>

            <form className="min-w-0" onSubmit={handleSubmit} noValidate>
              <VStack gap={4}>
                {authError ? (
                  <div
                    className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3"
                    role="alert"
                  >
                    <Text type="body" as="p" display="block">
                      {authError}
                    </Text>
                  </div>
                ) : null}

                <TextInput
                  label="Email"
                  type="email"
                  value={email}
                  onChange={(value) => {
                    setEmail(value);
                    if (authError) setAuthError(null);
                  }}
                  isRequired
                  autoComplete="username"
                  placeholder="ops@yourcompany.com"
                  width="100%"
                />

                <VStack gap={1}>
                  <TextInput
                    label="Password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(value) => {
                      setPassword(value);
                      if (authError) setAuthError(null);
                    }}
                    isRequired
                    autoComplete="current-password"
                    placeholder="Password"
                    width="100%"
                  />
                  <Button
                    label={showPassword ? 'Hide password' : 'Show password'}
                    variant="ghost"
                    size="sm"
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                  />
                </VStack>

                <Button
                  label={loading ? 'Signing in…' : 'Sign in to platform'}
                  variant="primary"
                  type="submit"
                  width="100%"
                  isLoading={loading}
                  isDisabled={loading}
                />
              </VStack>
            </form>
          </VStack>
        </Card>
      </div>
    </Theme>
  );
}