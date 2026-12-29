import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useCountBump } from '@/hooks/useCountBump';

const SHOP_PATHS = new Set(['/products', '/new-arrivals', '/best-sellers', '/collections']);

function isShopRoute(pathname: string): boolean {
  return SHOP_PATHS.has(pathname) || pathname.startsWith('/products/');
}

function isAccountRoute(pathname: string): boolean {
  return pathname === '/profile' || pathname === '/login' || pathname === '/register';
}

type TabProps = {
  label: string;
  active: boolean;
  badge?: number;
  badgeBump?: boolean;
  onClick?: () => void;
  href?: string;
  ariaLabel?: string;
  /** Fly-to-cart animation target */
  cartTarget?: boolean;
  children: React.ReactNode;
};

function BottomNavTab({
  label,
  active,
  badge,
  badgeBump,
  onClick,
  href,
  ariaLabel,
  cartTarget,
  children,
}: TabProps) {
  const className = `relative flex flex-1 flex-col items-center justify-center gap-0.5 py-2 touch-manipulation transition-all duration-200 active:scale-95 ${
    active ? 'text-teal-800' : 'text-slate-500 hover:text-slate-700'
  }`;

  const content = (
    <>
      <span
        data-cart-target={cartTarget ? 'true' : undefined}
        className={`relative flex h-8 w-8 items-center justify-center rounded-full transition-all duration-300 ${
          active ? 'bg-teal-700/10 tab-pop' : ''
        }`}
      >
        {children}
        {badge != null && badge > 0 && (
          <span
            className={`absolute -right-1 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-bold leading-none text-white ${
              badgeBump ? 'cart-bump' : ''
            }`}
            aria-hidden
          >
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </span>
      <span className={`text-[10px] font-semibold tracking-wide ${active ? 'text-teal-800' : ''}`}>
        {label}
      </span>
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={className}
        aria-current={active ? 'page' : undefined}
        aria-label={ariaLabel}
      >
        {content}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={className} aria-label={ariaLabel ?? label}>
      {content}
    </button>
  );
}

export function MobileBottomNav() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { itemCount, openDrawer } = useCart();
  const path = router.pathname;
  const cartBump = useCountBump(itemCount);

  const homeActive = path === '/';
  const shopActive = isShopRoute(path);
  const cartActive = path === '/cart';
  const accountHref = isAuthenticated ? '/profile' : '/login';
  const accountActive = isAccountRoute(path);

  return (
    <nav
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 md:hidden"
      style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom, 0px))' }}
      aria-label="Primary mobile navigation"
    >
      <div className="pointer-events-auto mx-auto w-[min(100%-1.25rem,28rem)]">
        <div className="mobile-dock flex h-[3.65rem] items-stretch overflow-hidden rounded-[1.35rem]">
          <BottomNavTab label="Home" href="/" active={homeActive}>
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={homeActive ? 2.25 : 1.75}
                d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
              />
            </svg>
          </BottomNavTab>

          <BottomNavTab label="Shop" href="/products" active={shopActive}>
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={shopActive ? 2.25 : 1.75}
                d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
              />
            </svg>
          </BottomNavTab>

          <BottomNavTab
            label="Cart"
            active={cartActive}
            badge={itemCount}
            badgeBump={cartBump}
            cartTarget
            ariaLabel={itemCount > 0 ? `Open cart, ${itemCount} items` : 'Open cart'}
            onClick={() => {
              if (path === '/cart') return;
              openDrawer();
            }}
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.75}
                d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
          </BottomNavTab>

          <BottomNavTab label="Account" href={accountHref} active={accountActive}>
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={accountActive ? 2.25 : 1.75}
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
          </BottomNavTab>
        </div>
      </div>
    </nav>
  );
}
