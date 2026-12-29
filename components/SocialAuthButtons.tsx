import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { socialAuthService, type PublicAuthProviders } from '@/services/socialAuthService';
import { tokenStorage } from '@/services/tokenStorage';
import { useAuth } from '@/context/AuthContext';
import { notificationService } from '@/services/notificationService';
import { getApiErrorMessage } from '@/lib/apiError';
import { postLoginHref } from '@/lib/roleRouting';
import type { AuthUser } from '@/services/authService';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (cfg: Record<string, unknown>) => void;
          renderButton: (el: HTMLElement, cfg: Record<string, unknown>) => void;
          prompt?: () => void;
        };
      };
    };
    AppleID?: {
      auth: {
        init: (cfg: Record<string, unknown>) => void;
        signIn: () => Promise<{
          authorization?: { id_token?: string };
          user?: { name?: { firstName?: string; lastName?: string } };
        }>;
      };
    };
  }
}

function loadScript(src: string, id: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.getElementById(id)) {
      resolve();
      return;
    }
    const s = document.createElement('script');
    s.id = id;
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(s);
  });
}

type Props = {
  /** Optional class for the wrapper */
  className?: string;
};

export function SocialAuthButtons({ className = '' }: Props) {
  const router = useRouter();
  const { setUser } = useAuth();
  const [providers, setProviders] = useState<PublicAuthProviders | null>(null);
  const [busy, setBusy] = useState<'google' | 'apple' | null>(null);
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const googleReady = useRef(false);

  useEffect(() => {
    let cancelled = false;
    socialAuthService
      .getPublicProviders()
      .then((p) => {
        if (!cancelled) setProviders(p);
      })
      .catch(() => {
        if (!cancelled) setProviders({ googleEnabled: false, appleEnabled: false });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const finishLogin = useCallback(
    async (token: string, user: AuthUser) => {
      tokenStorage.set(token);
      setUser({
        ...user,
        role: (user.role === 'admin' ? 'admin' : 'customer') as AuthUser['role'],
      });
      router.push(postLoginHref(user));
    },
    [router, setUser]
  );

  const handleGoogleCredential = useCallback(
    async (credential: string) => {
      setBusy('google');
      try {
        const res = await socialAuthService.loginWithGoogle(credential);
        await finishLogin(res.token, res.user);
      } catch (err) {
        notificationService.error(getApiErrorMessage(err, 'Google sign-in failed'));
      } finally {
        setBusy(null);
      }
    },
    [finishLogin]
  );

  useEffect(() => {
    if (!providers?.googleEnabled || !providers.googleClientId || !googleBtnRef.current) return;
    let cancelled = false;

    void (async () => {
      try {
        await loadScript('https://accounts.google.com/gsi/client', 'google-gsi');
        if (cancelled || !window.google || !googleBtnRef.current) return;
        if (!googleReady.current) {
          window.google.accounts.id.initialize({
            client_id: providers.googleClientId,
            callback: (resp: { credential?: string }) => {
              if (resp?.credential) void handleGoogleCredential(resp.credential);
            },
            auto_select: false,
            ux_mode: 'popup',
          });
          googleReady.current = true;
        }
        googleBtnRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: 'outline',
          size: 'large',
          width: googleBtnRef.current.offsetWidth || 320,
          text: 'continue_with',
          shape: 'pill',
        });
      } catch {
        // Fallback button still shown below if GIS fails
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [providers, handleGoogleCredential]);

  const handleApple = async () => {
    if (!providers?.appleEnabled || !providers.appleClientId) return;
    setBusy('apple');
    try {
      await loadScript(
        'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js',
        'apple-auth'
      );
      if (!window.AppleID) {
        throw new Error('Apple Sign In SDK unavailable');
      }
      window.AppleID.auth.init({
        clientId: providers.appleClientId,
        scope: 'name email',
        redirectURI: typeof window !== 'undefined' ? window.location.origin : '',
        usePopup: true,
      });
      const result = await window.AppleID.auth.signIn();
      const idToken = result?.authorization?.id_token;
      if (!idToken) {
        throw new Error('Apple did not return an identity token');
      }
      const res = await socialAuthService.loginWithApple(idToken);
      await finishLogin(res.token, res.user);
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Apple sign-in failed'));
    } finally {
      setBusy(null);
    }
  };

  if (!providers) {
    return null;
  }

  const showGoogle = providers.googleEnabled && Boolean(providers.googleClientId);
  const showApple = providers.appleEnabled && Boolean(providers.appleClientId);
  if (!showGoogle && !showApple) {
    return null;
  }

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="relative my-2">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-slate-200" />
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-4 bg-white text-foreground/70">Or continue with</span>
        </div>
      </div>

      {showGoogle ? (
        <div className="w-full min-h-[44px] flex justify-center">
          <div ref={googleBtnRef} className="w-full flex justify-center [&>div]:w-full" />
          {busy === 'google' ? (
            <p className="text-xs text-foreground/50 mt-1 text-center w-full">Signing in…</p>
          ) : null}
        </div>
      ) : null}

      {showApple ? (
        <button
          type="button"
          disabled={busy === 'apple'}
          onClick={() => void handleApple()}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-900 bg-black px-6 py-3 text-sm font-medium text-white hover:bg-slate-900 disabled:opacity-50 touch-manipulation"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M16.365 1.43c0 1.14-.42 2.2-1.18 3.02-.8.86-2.12 1.52-3.24 1.43-.14-1.1.4-2.26 1.16-3.04.8-.84 2.2-1.46 3.26-1.41zM20.9 17.2c-.56 1.28-.82 1.84-1.54 2.96-1 1.56-2.4 3.5-4.14 3.52-1.54.02-1.94-.98-4.04-.96-2.1.02-2.54 1-4.08.98-1.74-.02-3.08-1.78-4.08-3.34C1.4 17.04.1 12.7 2.3 9.74c1.1-1.5 2.84-2.44 4.52-2.44 1.78 0 2.9 1 4.38 1 1.42 0 2.28-1.02 4.32-1.02 1.54 0 3.16.84 4.26 2.28-3.74 2.04-3.14 7.36.12 7.64z" />
          </svg>
          {busy === 'apple' ? 'Signing in…' : 'Continue with Apple'}
        </button>
      ) : null}
    </div>
  );
}
