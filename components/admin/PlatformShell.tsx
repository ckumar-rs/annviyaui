import { ReactNode, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Theme } from '@astryxdesign/core/theme';
import { AppShell } from '@astryxdesign/core/AppShell';
import { Button } from '@astryxdesign/core/Button';
import {
  SideNav,
  SideNavHeading,
  SideNavItem,
  SideNavSection,
} from '@astryxdesign/core/SideNav';
import { TopNav, TopNavHeading } from '@astryxdesign/core/TopNav';
import { Text } from '@astryxdesign/core/Text';
import { useAuth } from '@/context/AuthContext';
import { canManagePlatform } from '@/lib/storeAccess';
import { getAuthSurface, setAuthSurface } from '@/lib/authSurface';
import { ShellWaitSkeleton } from '@/components/skeletons/AppSkeletons';
import {
  Activity,
  Building2,
  CreditCard,
  FileText,
  Gauge,
  Globe,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  LucideIcon,
  Package,
  Palette,
  Percent,
  Receipt,
  Settings,
  Share2,
  TrendingUp,
  Wallet,
} from '@/components/platform/icons';
import { themes, defaultThemeSlug } from '../../astryx-themes';

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  match: (path: string) => boolean;
};

type NavGroup = {
  id: string;
  label: string;
  items: NavItem[];
};

const PLATFORM_NAV_GROUPS: NavGroup[] = [
  {
    id: 'work',
    label: 'Work',
    items: [
      {
        href: '/platform',
        label: 'Overview',
        icon: LayoutDashboard,
        match: (p) => p === '/platform',
      },
      {
        href: '/platform/ops',
        label: 'Ops inbox',
        icon: Inbox,
        match: (p) => p.startsWith('/platform/ops'),
      },
      {
        href: '/platform/health',
        label: 'Health',
        icon: Activity,
        match: (p) => p.startsWith('/platform/health'),
      },
      {
        href: '/platform/tenants',
        label: 'Tenants',
        icon: Building2,
        match: (p) => p.startsWith('/platform/tenants'),
      },
      {
        href: '/platform/support',
        label: 'Support',
        icon: LifeBuoy,
        match: (p) => p.startsWith('/platform/support'),
      },
    ],
  },
  {
    id: 'money',
    label: 'Money',
    items: [
      {
        href: '/platform/plans',
        label: 'Plans',
        icon: CreditCard,
        match: (p) => p.startsWith('/platform/plans'),
      },
      {
        href: '/platform/fees',
        label: 'Fees & add-ons',
        icon: Percent,
        match: (p) => p.startsWith('/platform/fees'),
      },
      {
        href: '/platform/invoices',
        label: 'Invoices',
        icon: Receipt,
        match: (p) => p.startsWith('/platform/invoices'),
      },
      {
        href: '/platform/usage',
        label: 'Usage',
        icon: Gauge,
        match: (p) => p.startsWith('/platform/usage'),
      },
      {
        href: '/platform/revenue',
        label: 'Revenue',
        icon: TrendingUp,
        match: (p) => p.startsWith('/platform/revenue'),
      },
    ],
  },
  {
    id: 'config',
    label: 'Config',
    items: [
      {
        href: '/platform/domains',
        label: 'Domains',
        icon: Globe,
        match: (p) => p.startsWith('/platform/domains'),
      },
      {
        href: '/platform/themes',
        label: 'Themes',
        icon: Palette,
        match: (p) => p.startsWith('/platform/themes'),
      },
      {
        href: '/platform/gateways',
        label: 'Gateways',
        icon: Wallet,
        match: (p) => p.startsWith('/platform/gateways'),
      },
      {
        href: '/platform/social-auth',
        label: 'Social Auth',
        icon: Share2,
        match: (p) => p.startsWith('/platform/social-auth'),
      },
      {
        href: '/platform/audit',
        label: 'Audit',
        icon: FileText,
        match: (p) => p.startsWith('/platform/audit'),
      },
      {
        href: '/platform/settings',
        label: 'Settings',
        icon: Settings,
        match: (p) => p.startsWith('/platform/settings'),
      },
    ],
  },
];

function PlatformNavSections({ path }: { path: string }) {
  return (
    <>
      {PLATFORM_NAV_GROUPS.map((group) => (
        <SideNavSection key={group.id} title={group.label}>
          {group.items.map((item) => {
            const active = item.match(path);
            const Icon = item.icon;
            return (
              <SideNavItem
                key={item.href}
                as={Link}
                href={item.href}
                label={item.label}
                isSelected={active}
                icon={<Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden />}
              />
            );
          })}
        </SideNavSection>
      ))}
    </>
  );
}

export function PlatformShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { user, logout, loading } = useAuth();
  const path = router.pathname;

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/platform/login');
      return;
    }
    if (!canManagePlatform(user)) {
      router.replace('/');
      return;
    }
    const surface = getAuthSurface();
    if (surface === 'store') {
      router.replace('/admin');
      return;
    }
    if (surface !== 'platform') {
      setAuthSurface('platform');
    }
  }, [loading, user, router]);

  const sideNav = useMemo(
    () => (
      <SideNav
        header={
          <SideNavHeading
            superheading="Platform"
            heading="Tillwise"
            icon={
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-button text-button-text shrink-0">
                <Package className="h-4 w-4" strokeWidth={2} aria-hidden />
              </span>
            }
          />
        }
        footer={
          <Text type="supporting" as="p" display="block">
            Use <strong>Open store</strong> only for support. Merchants own their admin after
            invite.
          </Text>
        }
      >
        <PlatformNavSections path={path} />
      </SideNav>
    ),
    [path]
  );

  if (loading || !canManagePlatform(user)) {
    return (
      <ShellWaitSkeleton />
    );
  }

  return (
    <Theme theme={themes[defaultThemeSlug]} mode="light">
      <AppShell
        height="fill"
        variant="section"
        contentPadding={0}
        topNav={
          <TopNav
            heading={
              <TopNavHeading
                heading={user?.email || 'Platform'}
                subheading="Operator"
              />
            }
            endContent={
              <Button
                label="Sign out"
                variant="ghost"
                size="sm"
                icon={<LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden />}
                onClick={() => logout()}
              />
            }
          />
        }
        sideNav={sideNav}
        mobileNav={{
          breakpoint: 'md',
          content: sideNav,
        }}
      >
        {children}
      </AppShell>
    </Theme>
  );
}