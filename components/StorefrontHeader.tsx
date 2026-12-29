import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useStoreBrand } from '@/context/StoreBrandContext';
import { canManageStore } from '@/lib/storeAccess';
import { useCountBump } from '@/hooks/useCountBump';
import { SearchDiscovery } from '@/components/SearchDiscovery';
import { ShopMegaMenu } from '@/components/ShopMegaMenu';

const CUSTOMER_LINKS = [
  ['/products', 'Shop rice'],
  ['/new-arrivals', 'New'],
  ['/best-sellers', 'Best sellers'],
  ['/collections', 'Collections'],
  ['/gift-cards', 'Gift cards'],
] as const;

function BagMark({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
        d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
      />
    </svg>
  );
}

function IconSearch({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
      />
    </svg>
  );
}

function IconHeart({ filled, className = 'h-5 w-5' }: { filled?: boolean; className?: string }) {
  return (
    <svg
      className={className}
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
        d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
      />
    </svg>
  );
}

function IconCart({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
        d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
      />
    </svg>
  );
}

function IconUser({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
      />
    </svg>
  );
}

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      {open ? (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M6 18L18 6M6 6l12 12" />
      ) : (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 7h16M4 12h16M4 17h16" />
      )}
    </svg>
  );
}

export function StorefrontHeader() {
  const { user, isAuthenticated, logout } = useAuth();
  const { itemCount, openDrawer } = useCart();
  const cartBump = useCountBump(itemCount);
  const router = useRouter();
  const { storeName: brandName, logoUrl: brandLogo } = useStoreBrand();
  const logoLooksWide = !!brandLogo && /header|horizontal|wordmark|signature/i.test(brandLogo);
  const [logoIsWide, setLogoIsWide] = useState(logoLooksWide);

  useEffect(() => {
    setLogoIsWide(logoLooksWide);
  }, [logoLooksWide]);

  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchAutoVoice, setSearchAutoVoice] = useState(false);
  const [searchAutoImage, setSearchAutoImage] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [navIndicator, setNavIndicator] = useState({ left: 0, width: 0, ready: false });
  const [shopMegaOpen, setShopMegaOpen] = useState(false);

  const navTrackRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const shopMegaCloseTimer = useRef<number | null>(null);

  const isAdmin = canManageStore(user);
  const homeHref = '/';

  const openSearch = (opts?: { voice?: boolean; image?: boolean }) => {
    setMobileMenuOpen(false);
    setSearchAutoVoice(!!opts?.voice);
    setSearchAutoImage(!!opts?.image);
    setSearchOpen(true);
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchAutoVoice(false);
    setSearchAutoImage(false);
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearch();
      }
      if (e.key === 'Escape') {
        setUserMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!userMenuOpen) return;
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [userMenuOpen]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
    closeSearch();
  }, [router.asPath]);

  const isLinkActive = (href: string) => {
    if (href === '/products') {
      return router.pathname === '/products' || router.pathname.startsWith('/products/');
    }
    if (href === '/admin') {
      return router.pathname === '/admin' || router.pathname.startsWith('/admin');
    }
    return router.pathname === href;
  };

  useEffect(() => {
    const track = navTrackRef.current;
    if (!track) {
      setNavIndicator((s) => ({ ...s, ready: false }));
      return;
    }
    const active = track.querySelector<HTMLElement>('[data-nav-active="true"]');
    if (!active) {
      setNavIndicator((s) => ({ ...s, ready: false }));
      return;
    }
    const update = () => {
      const trackRect = track.getBoundingClientRect();
      const linkRect = active.getBoundingClientRect();
      setNavIndicator({
        left: linkRect.left - trackRect.left,
        width: linkRect.width,
        ready: true,
      });
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [router.pathname, mobileMenuOpen, shopMegaOpen]);

  const actionBtn =
    'group relative inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition-all duration-200 touch-manipulation hover:bg-teal-50 hover:text-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30 active:scale-95';

  return (
    <header
      className={`storefront-header sticky top-0 z-50 transition-[padding,background-color,box-shadow,border-color] duration-300 ${
        scrolled ? 'storefront-header--scrolled' : ''
      }`}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-teal-600/25 to-transparent" />

      <div className="page-shell">
        <div
          className={`flex items-center gap-2 sm:gap-3 transition-[height] duration-300 ${
            scrolled ? 'h-16 sm:h-[4.5rem]' : 'h-[4.5rem] sm:h-20'
          }`}
        >
          {/* Brand */}
          <Link
            href={homeHref}
            className="group relative flex min-w-0 shrink-0 items-center gap-2.5 touch-manipulation"
          >
            <span className="storefront-logo-glow absolute -inset-1 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
            {brandLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={brandLogo}
                alt={brandName || 'Store'}
                onLoad={(e) => {
                  const img = e.currentTarget;
                  setLogoIsWide(img.naturalWidth > img.naturalHeight * 1.6);
                }}
                className={
                  logoIsWide
                    ? 'relative h-10 w-auto max-w-[15.5rem] shrink object-contain object-left transition-transform duration-300 group-hover:scale-[1.02] sm:h-12 sm:max-w-[19.5rem]'
                    : 'relative h-9 w-9 shrink-0 rounded-xl object-contain ring-1 ring-slate-200/80 transition-transform duration-300 group-hover:scale-[1.04] sm:h-10 sm:w-10'
                }
              />
            ) : (
              <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-button text-button-text shadow-[0_8px_20px_-10px_rgba(26,67,52,0.7)] transition-transform duration-300 group-hover:scale-[1.04] sm:h-10 sm:w-10">
                <BagMark className="h-5 w-5 sm:h-[1.35rem] sm:w-[1.35rem]" />
              </span>
            )}
            {(!brandLogo || !logoIsWide) && (
              <span className="font-display min-w-0 truncate text-[1.15rem] font-bold tracking-tight text-foreground sm:text-xl">
                {brandName || 'Tillwise'}
              </span>
            )}
          </Link>

          {/* Desktop nav pill track + shop mega-menu (shoppers + admins previewing storefront) */}
          <nav
            className="relative ml-2 hidden min-w-0 flex-1 items-center justify-center lg:flex"
            aria-label="Primary"
            onMouseLeave={() => {
              if (shopMegaCloseTimer.current) window.clearTimeout(shopMegaCloseTimer.current);
              shopMegaCloseTimer.current = window.setTimeout(() => setShopMegaOpen(false), 160);
            }}
          >
            <div
              ref={navTrackRef}
              className="relative inline-flex max-w-full items-center gap-0.5 rounded-full border border-slate-200/80 bg-white/55 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] backdrop-blur-md"
            >
              <span
                className={`pointer-events-none absolute top-1 bottom-1 rounded-full bg-teal-700/10 shadow-[inset_0_0_0_1px_rgba(26,67,52,0.12)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  navIndicator.ready ? 'opacity-100' : 'opacity-0'
                }`}
                style={{
                  left: navIndicator.left,
                  width: navIndicator.width,
                }}
                aria-hidden
              />
              {CUSTOMER_LINKS.map(([href, label]) => {
                const active = isLinkActive(href);
                const isShop = href === '/products';
                if (isShop) {
                  return (
                    <button
                      key={href}
                      type="button"
                      data-nav-active={active || shopMegaOpen ? 'true' : 'false'}
                      aria-expanded={shopMegaOpen}
                      aria-haspopup="true"
                      onMouseEnter={() => {
                        if (shopMegaCloseTimer.current) window.clearTimeout(shopMegaCloseTimer.current);
                        setShopMegaOpen(true);
                      }}
                      onFocus={() => setShopMegaOpen(true)}
                      onClick={() => setShopMegaOpen((v) => !v)}
                      className={`relative z-[1] whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-medium tracking-tight transition-colors duration-200 ${
                        active || shopMegaOpen ? 'text-teal-900' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Shop
                    </button>
                  );
                }
                return (
                  <Link
                    key={href}
                    href={href}
                    data-nav-active={active ? 'true' : 'false'}
                    onMouseEnter={() => setShopMegaOpen(false)}
                    className={`relative z-[1] whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-medium tracking-tight transition-colors duration-200 ${
                      active ? 'text-teal-900' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </Link>
                );
              })}
            </div>
            <ShopMegaMenu
              open={shopMegaOpen}
              onKeepOpen={() => {
                if (shopMegaCloseTimer.current) window.clearTimeout(shopMegaCloseTimer.current);
                setShopMegaOpen(true);
              }}
              onClose={() => setShopMegaOpen(false)}
            />
          </nav>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            {isAdmin && (
              <Link
                href="/admin"
                className="hidden rounded-full border border-slate-200/90 bg-white/70 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-600/30 hover:bg-white hover:text-teal-900 touch-manipulation sm:inline-flex"
              >
                Dashboard
              </Link>
            )}

            {/* Search entry — opens Mobbin-style discovery */}
            <div className="relative hidden items-center md:flex">
              <button
                type="button"
                onClick={() => openSearch()}
                className="group inline-flex h-10 items-center gap-2 rounded-full border border-slate-200/90 bg-white/70 pl-3 pr-2 text-sm text-slate-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] transition-all duration-200 hover:border-teal-600/30 hover:bg-white hover:text-teal-800 hover:shadow-[0_10px_24px_-18px_rgba(26,67,52,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30"
                aria-label="Open search"
              >
                <IconSearch className="h-4 w-4" />
                <span className="hidden font-medium tracking-tight xl:inline">Search</span>
                <kbd className="ml-1 hidden rounded-md border border-slate-200/90 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-slate-400 sm:inline">
                  ⌘K
                </kbd>
              </button>
            </div>

            {/* Action cluster */}
            <div className="hidden items-center rounded-full border border-slate-200/80 bg-white/60 p-0.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] backdrop-blur-md md:flex">
              <Link
                href="/wishlist"
                className={`${actionBtn} ${isLinkActive('/wishlist') ? 'bg-teal-50 text-teal-800' : ''}`}
                aria-label="Wishlist"
              >
                <IconHeart filled={isLinkActive('/wishlist')} />
                <span
                  aria-hidden
                  className="pointer-events-none absolute -bottom-8 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[10px] font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100"
                >
                  Wishlist
                </span>
              </Link>
              <button
                type="button"
                data-cart-target
                onClick={openDrawer}
                className={actionBtn}
                aria-label={`Open cart${itemCount > 0 ? `, ${itemCount} items` : ''}`}
              >
                <IconCart />
                {itemCount > 0 && (
                  <span
                    className={`absolute right-0.5 top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-bold leading-none text-white shadow-sm ${
                      cartBump ? 'cart-bump' : ''
                    }`}
                    aria-hidden
                  >
                    {itemCount > 99 ? '99+' : itemCount}
                  </span>
                )}
                <span
                  aria-hidden
                  className="pointer-events-none absolute -bottom-8 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[10px] font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100"
                >
                  Cart
                </span>
              </button>

              <div className="relative user-menu-container" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((v) => !v)}
                  className={`${actionBtn} ${userMenuOpen ? 'bg-teal-50 text-teal-800' : ''} ${
                    isAuthenticated ? 'w-auto gap-2 px-1.5 pr-2.5' : ''
                  }`}
                  aria-expanded={userMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Account menu"
                >
                  {isAuthenticated ? (
                    <>
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-button text-xs font-semibold text-button-text">
                        {user?.name?.charAt(0).toUpperCase()}
                      </span>
                      <span className="hidden max-w-[7rem] truncate text-sm font-medium text-slate-700 xl:inline">
                        {user?.name}
                      </span>
                    </>
                  ) : (
                    <IconUser />
                  )}
                </button>

                {userMenuOpen && (
                  <div
                    role="menu"
                    className="menu-pop absolute right-0 z-50 mt-2 w-52 overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 py-1.5 shadow-[0_22px_50px_-24px_rgba(22,32,48,0.45)] backdrop-blur-xl"
                  >
                    {isAuthenticated ? (
                      <>
                        <Link
                          href="/profile"
                          role="menuitem"
                          className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-slate-700 transition-colors hover:bg-teal-50 hover:text-teal-900"
                          onClick={() => setUserMenuOpen(false)}
                        >
                          Profile
                        </Link>
                        <Link
                          href="/orders"
                          role="menuitem"
                          className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-slate-700 transition-colors hover:bg-teal-50 hover:text-teal-900"
                          onClick={() => setUserMenuOpen(false)}
                        >
                          My orders
                        </Link>
                        {canManageStore(user) && (
                          <Link
                            href="/admin"
                            role="menuitem"
                            className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-slate-700 transition-colors hover:bg-teal-50 hover:text-teal-900"
                            onClick={() => setUserMenuOpen(false)}
                          >
                            Admin panel
                          </Link>
                        )}
                        <div className="my-1 border-t border-slate-100" />
                        <button
                          type="button"
                          role="menuitem"
                          className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800"
                          onClick={() => {
                            logout();
                            setUserMenuOpen(false);
                          }}
                        >
                          Log out
                        </button>
                      </>
                    ) : (
                      <>
                        <Link
                          href="/login"
                          role="menuitem"
                          className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-slate-700 transition-colors hover:bg-teal-50 hover:text-teal-900"
                          onClick={() => setUserMenuOpen(false)}
                        >
                          Log in
                        </Link>
                        <Link
                          href="/register"
                          role="menuitem"
                          className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium text-teal-800 transition-colors hover:bg-teal-50"
                          onClick={() => setUserMenuOpen(false)}
                        >
                          Create account
                        </Link>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Mobile controls */}
            <button
              type="button"
              onClick={() => openSearch()}
              className={`${actionBtn} md:hidden`}
              aria-label="Search"
              aria-expanded={searchOpen}
            >
              <IconSearch />
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen((v) => !v);
                closeSearch();
              }}
              className={`${actionBtn} lg:hidden`}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              <MenuIcon open={mobileMenuOpen} />
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="mobile-sheet border-t border-slate-200/70 pb-4 pt-3 lg:hidden">
            <div className="flex flex-col gap-1">
              {isAdmin && (
                <Link
                  href="/admin"
                  style={{ animationDelay: '0ms' }}
                  className={`mobile-sheet-item flex items-center justify-between rounded-xl px-3.5 py-3 text-sm font-medium transition-colors ${
                    isLinkActive('/admin') ? 'bg-teal-700/10 text-teal-900' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Dashboard
                  {isLinkActive('/admin') && <span className="h-1.5 w-1.5 rounded-full bg-teal-700" />}
                </Link>
              )}
              {CUSTOMER_LINKS.map(([href, label], i) => {
                const active = isLinkActive(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    style={{ animationDelay: `${(i + (isAdmin ? 1 : 0)) * 35}ms` }}
                    className={`mobile-sheet-item flex items-center justify-between rounded-xl px-3.5 py-3 text-sm font-medium transition-colors ${
                      active ? 'bg-teal-700/10 text-teal-900' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {href === '/products' ? 'Shop' : label}
                    {active && <span className="h-1.5 w-1.5 rounded-full bg-teal-700" />}
                  </Link>
                );
              })}

              <Link
                href="/wishlist"
                className="mobile-sheet-item flex items-center gap-2 rounded-xl px-3.5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
                style={{ animationDelay: '180ms' }}
                onClick={() => setMobileMenuOpen(false)}
              >
                <IconHeart />
                Wishlist
              </Link>
              <button
                type="button"
                className="mobile-sheet-item flex w-full items-center gap-2 rounded-xl px-3.5 py-3 text-left text-sm font-medium text-slate-700 hover:bg-slate-100"
                style={{ animationDelay: '210ms' }}
                onClick={() => {
                  setMobileMenuOpen(false);
                  openDrawer();
                }}
              >
                <IconCart />
                Cart
                {itemCount > 0 && (
                  <span
                    className={`ml-auto rounded-full bg-gold-500 px-2 py-0.5 text-[11px] font-bold text-white ${
                      cartBump ? 'cart-bump' : ''
                    }`}
                  >
                    {itemCount}
                  </span>
                )}
              </button>
            </div>

            <div className="mt-3 border-t border-slate-200/80 pt-3">
              {isAuthenticated ? (
                <div className="space-y-1">
                  <div className="mb-2 flex items-center gap-2.5 px-3.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-button text-sm font-semibold text-button-text">
                      {user?.name?.charAt(0).toUpperCase()}
                    </span>
                    <span className="truncate text-sm font-semibold text-slate-800">{user?.name}</span>
                  </div>
                  <Link
                    href="/profile"
                    className="block rounded-xl px-3.5 py-2.5 text-sm text-slate-700 hover:bg-slate-100"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Profile
                  </Link>
                  <Link
                    href="/orders"
                    className="block rounded-xl px-3.5 py-2.5 text-sm text-slate-700 hover:bg-slate-100"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    My orders
                  </Link>
                  {canManageStore(user) && (
                    <Link
                      href="/admin"
                      className="block rounded-xl px-3.5 py-2.5 text-sm text-slate-700 hover:bg-slate-100"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Admin panel
                    </Link>
                  )}
                  <button
                    type="button"
                    className="w-full rounded-xl px-3.5 py-2.5 text-left text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                    onClick={() => {
                      logout();
                      setMobileMenuOpen(false);
                    }}
                  >
                    Log out
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 px-1">
                  <Link
                    href="/login"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-center text-sm font-medium text-slate-700 transition hover:border-teal-600/30 hover:text-teal-800"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Log in
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-xl bg-button px-3 py-2.5 text-center text-sm font-semibold text-button-text transition hover:opacity-95 active:scale-[0.98]"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Sign up
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <SearchDiscovery
        open={searchOpen}
        onClose={closeSearch}
        autoVoice={searchAutoVoice}
        autoImage={searchAutoImage}
        storeName={brandName}
      />
    </header>
  );
}
