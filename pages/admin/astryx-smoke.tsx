import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminPage } from '@/components/admin/ui';
import { SEO } from '@/components/SEO';
import { useAuth } from '@/context/AuthContext';
import { canManageStore } from '@/lib/storeAccess';
import { AdminListSkeleton } from '@/components/skeletons/AppSkeletons';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';

export default function AstryxSmokePage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const [note, setNote] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.push('/login?redirect=' + encodeURIComponent('/admin/astryx-smoke'));
      return;
    }
    if (!canManageStore(user)) {
      router.replace('/');
    }
  }, [authLoading, isAuthenticated, user, router]);

  if (authLoading) {
    return (
      <AdminShell>
        <div className="flex min-h-[50vh] items-center justify-center">
          <AdminListSkeleton />
        </div>
      </AdminShell>
    );
  }

  if (!isAuthenticated || !canManageStore(user)) {
    return null;
  }

  return (
    <>
      <SEO title="Astryx smoke — Store admin" noindex />
      <AdminShell>
        <AdminPage>
          <VStack gap={4}>
            <VStack gap={1}>
              <Heading level={1}>Astryx smoke test</Heading>
              <Text type="supporting" as="p" display="block">
                Verifies cascade layers and Astryx primitives inside AdminShell.
              </Text>
            </VStack>

            <Card padding={4}>
              <VStack gap={3}>
                <Heading level={3}>Form sample</Heading>
                <TextInput
                  label="Store note"
                  value={note}
                  onChange={(value) => setNote(value)}
                  description="Typed text should use theme tokens, not clash with Tailwind preflight."
                />
                <Button
                  label="Save (no-op)"
                  variant="primary"
                  onClick={() => setNote(note.trim())}
                />
              </VStack>
            </Card>

            <Card padding={4} variant="muted">
              <Text type="body" as="p" display="block">
                Current note: {note || '—'}
              </Text>
            </Card>
          </VStack>
        </AdminPage>
      </AdminShell>
    </>
  );
}