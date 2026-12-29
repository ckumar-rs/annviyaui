import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@/context/AuthContext';
import { authService } from '@/services/authService';
import { canManageStore } from '@/lib/storeAccess';
import { Layout } from '@/components/Layout';
import { AuthWaitSkeleton } from '@/components/skeletons/AppSkeletons';

export default function AuthCallback() {
  const router = useRouter();
  const { setUser } = useAuth();

  useEffect(() => {
    if (!router.isReady) {
      return;
    }

    const fetchUser = async () => {
      try {
        const userData = await authService.bootstrapSession();
        if (!userData) {
          router.push('/login?error=auth_failed');
          return;
        }
        setUser(userData);
        if (canManageStore(userData)) {
          router.push('/admin');
        } else {
          router.push('/');
        }
      } catch (error) {
        console.error('Error fetching user:', error);
        router.push('/login?error=auth_failed');
      }
    };

    void fetchUser();
  }, [router, setUser]);

  return (
    <Layout>
      <div className="min-h-screen flex items-center justify-center">
        <AuthWaitSkeleton label="Completing sign in" />
      </div>
    </Layout>
  );
}
