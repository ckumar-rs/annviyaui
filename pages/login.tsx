import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { Layout } from '@/components/Layout';
import { SEO } from '@/components/SEO';
import { useAuth } from '@/context/AuthContext';
import { notificationService } from '@/services/notificationService';
import { useStoreBrand, brandPageTitle } from '@/context/StoreBrandContext';
import { hasStoreMembership, isOnboardingPath, markMerchantOnboarding, postLoginHref, safePostLoginRedirect } from '@/lib/roleRouting';
import { SocialAuthButtons } from '@/components/SocialAuthButtons';
import { canManagePlatform, canManageStore } from '@/lib/storeAccess';
import { setAuthSurface, clearAuthSurface } from '@/lib/authSurface';
import { clearImpersonation } from '@/lib/tenantAdminSession';
import {
  storefrontInputClassName,
  storefrontLabelClassName,
  storefrontPrimaryButtonClassName,
} from '@/lib/storefrontFormStyles';

export default function Login() {
  const { storeName } = useStoreBrand();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const router = useRouter();

  const { login, logout, user } = useAuth();

  useEffect(() => {
    if (router.query.error) {
      const error = router.query.error as string;
      if (error === 'external_login_failed') {
        notificationService.error('Social login failed. Please try again.');
      } else if (error === 'no_token') {
        notificationService.error('Authentication failed. Please try again.');
      }
      router.replace('/login', undefined, { shallow: true });
    }
  }, [router.query.error, router]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (!email.trim()) {
      setAuthError(null);
      notificationService.error('Please enter your email address');
      return;
    }

    if (!password.trim()) {
      setAuthError(null);
      notificationService.error('Please enter your password');
      return;
    }

    setLoading(true);
    setAuthError(null);
    try {
      await login(email.trim().toLowerCase(), password);
      notificationService.success('Welcome back!');
    } catch (error) {
      const errorMessage =
        (error as Error & { userMessage?: string }).userMessage ||
        'Login failed. Please check your credentials.';
      setAuthError(errorMessage);
      notificationService.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!router.isReady || !user) return;

    if (canManagePlatform(user) && !hasStoreMembership(user) && !canManageStore(user)) {
      clearAuthSurface();
      clearImpersonation();
      logout().catch(() => undefined);
      setAuthError('Platform operators must sign in at /platform/login');
      notificationService.error('Use the platform console sign-in URL');
      return;
    }

    if (canManageStore(user) || hasStoreMembership(user)) {
      setAuthSurface('store');
      clearImpersonation();
    }

    const invite = typeof router.query.invite === 'string' ? router.query.invite : null;
    if (invite) {
      router.push(`/invite/${encodeURIComponent(invite)}`);
      return;
    }
    const rawRedirect =
      typeof router.query.redirect === 'string'
        ? router.query.redirect
        : typeof router.query.next === 'string'
          ? router.query.next
          : null;
    if (rawRedirect && isOnboardingPath(rawRedirect.split('?')[0])) {
      markMerchantOnboarding();
    }
    const redirect = safePostLoginRedirect(user, rawRedirect);
    if (redirect) {
      router.push(redirect);
      return;
    }
    if (canManagePlatform(user) && !hasStoreMembership(user)) {
      router.push('/');
      return;
    }
    router.push(postLoginHref(user) === '/platform' ? '/admin' : postLoginHref(user));
  }, [user, router, router.isReady]);

  return (
    <>
      <SEO title={brandPageTitle('Sign In', storeName)} noindex nofollow />
      <Layout>
        <div className="relative flex min-h-[70vh] items-center justify-center overflow-hidden px-4 py-12 sm:px-6 lg:px-8">
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-teal-50/80 via-transparent to-slate-100/60"
            aria-hidden
          />
          <div className="relative z-10 w-full max-w-md min-w-0">
            <div className="bg-white rounded-3xl shadow-sm p-8 sm:p-10 border-2 border-slate-200">
              <div className="text-center mb-8">
                <div className="w-16 h-16 mx-auto mb-4 bg-button rounded-2xl flex items-center justify-center">
                  <svg
                    className="w-8 h-8 text-button-text"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                    />
                  </svg>
                </div>
                <h1 className="text-3xl font-bold text-foreground mb-2">Welcome back</h1>
                <p className="text-foreground/80">Sign in to continue shopping</p>
              </div>

              <form className="space-y-5 min-w-0" onSubmit={handleSubmit} noValidate>
                {authError ? (
                  <div
                    className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                    role="alert"
                  >
                    {authError}
                  </div>
                ) : null}

                <div>
                  <label htmlFor="login-email" className={storefrontLabelClassName}>
                    Email address <span className="text-button">*</span>
                  </label>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (authError) setAuthError(null);
                    }}
                    className={storefrontInputClassName}
                    placeholder="you@example.com"
                  />
                </div>

                <div>
                  <label htmlFor="login-password" className={storefrontLabelClassName}>
                    Password <span className="text-button">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (authError) setAuthError(null);
                      }}
                      className={`${storefrontInputClassName} pr-12`}
                      placeholder="Enter your password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-sm font-medium text-button hover:text-button-200 touch-manipulation"
                      aria-pressed={showPassword}
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between min-w-0">
                  <div className="flex items-center gap-2">
                    <input
                      id="remember-me"
                      name="remember-me"
                      type="checkbox"
                      className="h-4 w-4 text-button focus:ring-button/50 border-slate-200 rounded touch-manipulation"
                    />
                    <label htmlFor="remember-me" className="text-sm text-foreground">
                      Remember me
                    </label>
                  </div>
                  <Link
                    href="/forgot-password"
                    className="text-sm font-medium text-button hover:text-button-200 touch-manipulation"
                  >
                    Forgot password?
                  </Link>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className={`${storefrontPrimaryButtonClassName} w-full`}
                >
                  {loading ? 'Signing in…' : 'Sign in'}
                </button>
              </form>

              <SocialAuthButtons />

              <p className="mt-6 text-center text-sm text-foreground/70">
                Don&apos;t have an account?{' '}
                <Link
                  href="/register"
                  className="font-semibold text-button hover:text-button-200"
                >
                  Sign up for free
                </Link>
              </p>
            </div>
          </div>
        </div>
      </Layout>
    </>
  );
}