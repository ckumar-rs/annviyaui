import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { AuthWaitSkeleton } from '@/components/skeletons/AppSkeletons';

/** Legacy URL — platform console lives at /platform. */
export default function PlatformAdminRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/platform');
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-primary">
      <AuthWaitSkeleton label="Opening platform" />
    </div>
  );
}
