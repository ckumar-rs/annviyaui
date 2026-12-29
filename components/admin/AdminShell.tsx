import { ReactNode, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Theme } from '@astryxdesign/core/theme';
import { AppShell } from '@astryxdesign/core/AppShell';
import { Banner } from '@astryxdesign/core/Banner';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import {
  SideNav,
  SideNavHeading,
  SideNavItem,
  SideNavSection,
} from '@astryxdesign/core/SideNav';
import { TopNav, TopNavHeading } from '@astryxdesign/core/TopNav';
import { useAuth } from '@/context/AuthContext';
import { displayStoreName as remapStoreName, useStoreBrand } from '@/context/StoreBrandContext';
import { canManageStore, isStoreOwner } from '@/lib/storeAccess';
import { hasStoreMembership } from '@/lib/roleRouting';
import { getAuthSurface } from '@/lib/authSurface';
import {
  clearImpersonation,
  getImpersonation,
  impersonationMinutesRemaining,
  type Impersonation,
} from '@/lib/tenantAdminSession';
import { billingService, type PlanEntitlement } from '@/services/billingService';
import { authService, type TenantMembership } from '@/services/authService';
import { platformService } from '@/services/platformService';
import { notificationService } from '@/services/notificationService';
import { getApiErrorMessage } from '@/lib/apiError';
import {
  BarChart3,
  CreditCard,
  ExternalLink,
  Gift,
  Images,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  LucideIcon,
  Megaphone,
  Package,
  Rocket,
  RotateCcw,
  Settings,
  ShoppingBag,
  Star,
  Store,
  Tag,
  Users,
  UsersRound,
} from '@/components/platform/icons';
import { AdminAgentChat } from '@/components/admin/AdminAgentChat';
import { themes, defaultThemeSlug } from '../../astryx-themes';

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  match: (path: string) => boolean;
  featureKey?: string;
  ownerOnly?: boolean;
};

type NavGroup = {
  id: string;
  label: string;
  items: NavItem[];
};

type StoreNavItem = NavItem & { locked?: boolean };

const STORE_NAV_GROUPS: NavGroup[] = [
  {
    id: 'commerce',
    label: 'Commerce',
    items: [
      {
        href: '/admin',
        label: 'Dashboard',
        icon: LayoutDashboard,
        match: (p) => p === '/admin',
      },
      {
        href: '/admin/products',
        label: 'Products',
        icon: Package,
        match: (p) => p.startsWith('/admin/products'),
      },
      {
        href: '/admin/categories',
        label: 'Categories',
        icon: Layers,
        match: (p) => p.startsWith('/admin/categories'),
      },
      {
        href: '/admin/orders-dashboard',
        label: 'Orders dashboard',
        icon: BarChart3,
        match: (p) => p.startsWith('/admin/orders-dashboard'),
      },
      {
        href: '/admin/orders',
        label: 'Orders',
        icon: ShoppingBag,
        match: (p) => p === '/admin/orders' || p.startsWith('/admin/orders?'),
      },
      {
        href: '/admin/returns',
        label: 'Returns',
        icon: RotateCcw,
        match: (p) => p.startsWith('/admin/returns'),
      },
      {
        href: '/admin/customers',
        label: 'Customers',
        icon: Users,
        match: (p) => p.startsWith('/admin/customers'),
      },
      {
        href: '/admin/support',
        label: 'Support',
        icon: LifeBuoy,
        match: (p) => p.startsWith('/admin/support'),
      },
    ],
  },
  {
    id: 'growth',
    label: 'Growth',
    items: [
      {
        href: '/admin/coupons',
        label: 'Coupons',
        icon: Tag,
        match: (p) => p.startsWith('/admin/coupons'),
      },
      {
        href: '/admin/gift-cards',
        label: 'Gift cards',
        icon: Gift,
        match: (p) => p.startsWith('/admin/gift-cards'),
        featureKey: 'gift_cards',
      },
      {
        href: '/admin/conversion',
        label: 'Conversion',
        icon: Megaphone,
        match: (p) => p.startsWith('/admin/conversion'),
        featureKey: 'abandoned_cart',
      },
      {
        href: '/admin/reviews',
        label: 'Reviews',
        icon: Star,
        match: (p) => p.startsWith('/admin/reviews'),
        featureKey: 'review_moderation',
      },
      {
        href: '/admin/slideshow',
        label: 'Slideshow',
        icon: Images,
        match: (p) => p.startsWith('/admin/slideshow'),
      },
    ],
  },
  {
    id: 'store',
    label: 'Store',
    items: [
      {
        href: '/admin/settings',
        label: 'Settings',
        icon: Settings,
        match: (p) => p.startsWith('/admin/settings'),
        ownerOnly: true,
      },
      {
        href: '/admin/billing',
        label: 'Billing',
        icon: CreditCard,
        match: (p) => p.startsWith('/admin/billing'),
        ownerOnly: true,
      },
      {
        href: '/admin/team',
        label: 'Team',
        icon: UsersRound,
        match: (p) => p.startsWith('/admin/team'),
        ownerOnly: true,
      },
      {
        href: '/onboarding',
        label: 'Onboarding',
        icon: Rocket,
        match: (p) => p.startsWith('/onboarding'),
        ownerOnly: true,
      },
    ],
  },
];

function hasFeature(ents: PlanEntitlement[] | null, key?: string): boolean {
  if (!key) return true;
  if (!ents) return true;
  const row = ents.find((e) => e.featureKey === key);
  return !!row?.isEnabled;
}

function StoreNavSections({ groups, path }: { groups: NavGroup[]; path: string }) {
  return (
    <>
      {groups.map((group) => (
        <SideNavSection key={group.id} title={group.label}>
          {group.items.map((item) => {
            const row = item as StoreNavItem;
            const active = row.match(path);
            const Icon = row.icon;
            const href = row.locked ? '/admin/billing' : row.href;
            return (
              <SideNavItem
                key={row.href}
                as={Link}
                href={href}
                label={row.label}
                isSelected={active}
                icon={<Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden />}
                endContent={
                  row.locked ? <Badge variant="warning" label="Plan" /> : undefined
                }
              />
            );
          })}
        </SideNavSection>
      ))}
    </>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { user, logout, setUser } = useAuth();
  const { storeName } = useStoreBrand();
  const [entitlements, setEntitlements] = useState<PlanEntitlement[] | null>(null);
  const [planName, setPlanName] = useState<string | null>(null);
  const [impersonation, setImpersonationState] = useState<Impersonation | null>(null);
  const [memberships, setMemberships] = useState<TenantMembership[]>([]);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    setImpersonationState(getImpersonation());
  }, [router.asPath]);

  useEffect(() => {
    if (!user) return;
    if (getImpersonation()) return;
    if (getAuthSurface() === 'platform' && router.pathname.startsWith('/admin')) {
      router.replace('/platform');
    }
  }, [user, router.pathname, router]);

  useEffect(() => {
    if (!user) return;
    if (getImpersonation()) return;
    if (getAuthSurface() === 'platform') return;
    if (!canManageStore(user) && !hasStoreMembership(user)) return;
    if (!router.pathname.startsWith('/admin')) return;
    if (router.pathname.startsWith('/admin/billing')) return;

    let cancelled = false;
    platformService
      .getProgress()
      .then((p) => {
        if (cancelled) return;
        const needsPlan = p.requiresPlan || !p.subscriptionActive;
        const unpublished = p.step !== 'Published';
        if (needsPlan || unpublished) {
          router.replace('/onboarding');
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [user, router.pathname, router]);

  useEffect(() => {
    if (!canManageStore(user)) return;
    let cancelled = false;
    billingService
      .getCurrent()
      .then((summary) => {
        if (cancelled) return;
        setEntitlements(summary.subscription?.entitlements ?? []);
        setPlanName(summary.subscription?.planName ?? summary.subscription?.planId ?? null);
      })
      .catch(() => {
        if (!cancelled) {
          setEntitlements([]);
          setPlanName(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [user, impersonation?.tenantId]);

  useEffect(() => {
    if (!canManageStore(user) || impersonation) {
      setMemberships([]);
      return;
    }
    let cancelled = false;
    authService
      .listMemberships()
      .then((rows) => {
        if (!cancelled) setMemberships(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (!cancelled) setMemberships([]);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id, impersonation]);

  const path = router.pathname;
  const owner = isStoreOwner(user);
  const showStoreNav =
    Boolean(impersonation) ||
    ((canManageStore(user) || hasStoreMembership(user)) && getAuthSurface() !== 'platform');

  const storeGroups = useMemo(() => {
    if (!showStoreNav) return [];
    return STORE_NAV_GROUPS.map((group) => ({
      ...group,
      items: group.items
        .filter((item) => !item.ownerOnly || owner || Boolean(impersonation))
        .map((item) => ({
          ...item,
          locked: item.featureKey ? !hasFeature(entitlements, item.featureKey) : false,
        })),
    })).filter((g) => g.items.length > 0);
  }, [entitlements, owner, showStoreNav, impersonation]);

  const displayStoreName = remapStoreName(
    impersonation?.tenantName ||
      user?.storeName ||
      user?.tenantName ||
      storeName ||
      'Store'
  );

  const exitImpersonation = () => {
    clearImpersonation();
    setImpersonationState(null);
    router.push('/platform');
  };

  const onSwitchTenant = async (tenantId: string) => {
    if (!tenantId || tenantId === user?.tenantId) return;
    setSwitching(true);
    try {
      clearImpersonation();
      const res = await authService.switchTenant(tenantId);
      setUser(res.user);
      notificationService.success(`Switched to ${res.user.storeName || res.user.tenantName || 'store'}`);
      router.replace('/admin');
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Could not switch store'));
    } finally {
      setSwitching(false);
    }
  };

  const tenantSwitcher =
    !impersonation && memberships.length > 1 ? (
      <label className="block px-3 pb-2">
        <span className="sr-only">Switch store</span>
        <select
          className="w-full rounded-md border border-foreground/15 bg-primary/40 px-2 py-1.5 text-xs text-foreground"
          value={user?.tenantId || ''}
          disabled={switching}
          onChange={(e) => onSwitchTenant(e.target.value)}
        >
          {memberships.map((m) => (
            <option key={m.tenantId} value={m.tenantId}>
              {remapStoreName(m.storeName || m.tenantName || m.tenantSlug || m.tenantId)}
              {m.role ? ` (${m.role})` : ''}
            </option>
          ))}
        </select>
      </label>
    ) : null;

  const sideNav = useMemo(
    () => (
      <SideNav
        header={
          <SideNavHeading
            superheading="Store admin"
            heading={displayStoreName}
            subheading={planName ? `Plan · ${planName}` : undefined}
            icon={
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-button text-button-text shrink-0">
                <Store className="h-4 w-4" strokeWidth={2} aria-hidden />
              </span>
            }
          />
        }
        topContent={tenantSwitcher}
        footer={
          <SideNavItem
            as={Link}
            href="/"
            label="View storefront"
            icon={<ExternalLink className="h-4 w-4" strokeWidth={1.75} aria-hidden />}
          />
        }
      >
        <StoreNavSections groups={storeGroups} path={path} />
      </SideNav>
    ),
    [displayStoreName, planName, path, storeGroups, tenantSwitcher]
  );

  const impersonationBanner = impersonation ? (
    <Banner
      status="warning"
      container="section"
      collapsible={false}
      title={
        <>
          Impersonating — store admin as <strong>{impersonation.tenantName}</strong>
        </>
      }
      description={
        impersonationMinutesRemaining() != null
          ? `${impersonationMinutesRemaining()} min left`
          : undefined
      }
      endContent={
        <Button label="End session" size="sm" variant="primary" onClick={exitImpersonation} />
      }
    />
  ) : null;

  return (
    <Theme theme={themes[defaultThemeSlug]} mode="light">
      <AppShell
        height="fill"
        variant="section"
        contentPadding={0}
        banner={impersonationBanner}
        topNav={
          <TopNav
            heading={
              /* Account chrome only — page owns the H1; SideNav owns store brand */
              <TopNavHeading
                heading={user?.email || 'Account'}
                subheading={
                  user?.membershipRole ? String(user.membershipRole) : undefined
                }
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
        sideNav={showStoreNav ? sideNav : undefined}
        mobileNav={
          showStoreNav
            ? {
                breakpoint: 'md',
                content: sideNav,
              }
            : false
        }
      >
        {children}
        {showStoreNav ? <AdminAgentChat /> : null}
      </AppShell>
    </Theme>
  );
}