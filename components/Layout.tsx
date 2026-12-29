import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { VersionInfo } from './VersionInfo';
import { ScrollToTop } from './ScrollToTop';
import { PaymentMethods } from './PaymentMethods';
import { CartDrawer } from './CartDrawer';
import { MobileBottomNav } from './MobileBottomNav';
import { StorefrontHeader } from './StorefrontHeader';
import { Chatbot } from './Chatbot';
import { useStoreBrand } from '@/context/StoreBrandContext';
import { canManageStore } from '@/lib/storeAccess';
import { Button } from '@astryxdesign/core/Button';
import { useStorefrontSettings } from '@/hooks/useStorefrontSettings';
import { ChatOrderConnectLinks } from '@/components/ChatOrderConnectLinks';

export const Layout: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user } = useAuth();
  const { itemCount } = useCart();
  const { storeName: brandName, logoUrl: brandLogo, config } = useStoreBrand();
  const { storefront: storefrontSettings } = useStorefrontSettings();

  const paymentSettings = storefrontSettings;

  const isCustomerStorefront = !canManageStore(user);
  // Floating agent chat uses the Chatbot placement flag (defaults on). Help composer
  // widgets on Home/Help/Contact still require helpComposerEnabled.
  const showHelpChatbot = !!storefrontSettings?.helpComposerOnChatbot;

  const showFooterCta = storefrontSettings?.footerCtaEnabled !== false;
  const ctaHeadline =
    storefrontSettings?.footerCtaHeadline?.trim() || 'Every grain, a blessing';
  const ctaSubhead =
    storefrontSettings?.footerCtaSubhead?.trim() ||
    'Shop Annviya rice packs for the weekday pot, guests, and gifts.';
  const storedCtaLabel = storefrontSettings?.footerCtaButtonLabel?.trim() || '';
  const ctaButtonLabel =
    !storedCtaLabel || /^(shop the rice|shop rice)$/i.test(storedCtaLabel)
      ? 'Shop rice packs'
      : storedCtaLabel;
  const ctaButtonHref = (() => {
    const href = storefrontSettings?.footerCtaButtonHref?.trim() || '/products';
    return href.startsWith('/') && !href.startsWith('//') ? href : '/products';
  })();
  const footerAbout =
    storefrontSettings?.footerAbout?.trim() ||
    (brandName
      ? `${brandName} is a house of rice. Ann is grain and nourishment. Every grain, a blessing — from the weekday pot to the celebration table.`
      : 'A house of rice. Every grain, a blessing — from the weekday pot to the celebration table.');

  const showProducts = storefrontSettings?.footerShowProducts !== false;
  // Platform SaaS pricing lives on the marketing site — never link it from tenant storefronts.
  const showAbout = storefrontSettings?.footerShowAbout !== false;
  const showCart =
    storefrontSettings?.footerShowCart !== false && user?.role !== 'admin';
  const showHelp = storefrontSettings?.footerShowHelp !== false;
  const showContact = storefrontSettings?.footerShowContact !== false;
  const showTerms = storefrontSettings?.footerShowTerms !== false;
  const showPrivacy = storefrontSettings?.footerShowPrivacy !== false;
  const showConnect = storefrontSettings?.footerShowConnect !== false;
  const showQuickLinks = showProducts || showAbout || showCart;
  const showSupport = showHelp || showContact || showTerms || showPrivacy;

  const platformBanner =
    (config?.platformBanner && config.platformBanner.trim()) ||
    (config?.maintenanceMode ? 'We are performing scheduled maintenance. Some features may be unavailable.' : '');

  return (
    <div className="min-h-screen flex flex-col bg-primary overflow-x-hidden w-full">
      <StorefrontHeader />

      {platformBanner ? (
        <div
          role="status"
          className={`px-4 py-2.5 text-center text-sm font-medium ${
            config?.maintenanceMode
              ? 'bg-amber-600 text-white'
              : 'bg-slate-900 text-white'
          }`}
        >
          {platformBanner}
        </div>
      ) : null}

      <main className={`flex-grow w-full min-w-0 overflow-x-hidden ${isCustomerStorefront ? 'pb-mobile-nav md:pb-0' : ''}`}>
        {children}
      </main>

      {showFooterCta ? (
        <section className="border-y border-teal-800/10 bg-gradient-to-br from-teal-800 to-slate-900 text-white">
          <div className="page-shell flex flex-col gap-6 py-14 sm:flex-row sm:items-end sm:justify-between sm:py-16">
            <div className="max-w-xl">
              <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                {ctaHeadline}
              </h2>
              <p className="mt-3 text-lg text-teal-50/80">{ctaSubhead}</p>
            </div>
            <div className="shrink-0">
              <Button
                label={ctaButtonLabel}
                variant="secondary"
                href={ctaButtonHref}
                as={Link}
              />
            </div>
          </div>
        </section>
      ) : null}

      <footer className="mt-auto border-t border-slate-200 bg-white text-slate-600">
        <div className="page-shell py-12">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="min-w-0">
              {brandLogo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={brandLogo}
                  alt={brandName || 'Store'}
                  className="mb-4 h-14 w-auto max-w-[18rem] object-contain object-left sm:h-16"
                />
              ) : (
                <h3 className="font-display text-xl font-bold mb-4 text-slate-900">
                  {brandName || 'Tillwise'}
                </h3>
              )}
              <p className="text-slate-600 leading-relaxed break-words">{footerAbout}</p>
            </div>
            {showQuickLinks ? (
              <div className="min-w-0">
                <h4 className="font-semibold mb-4 text-slate-900">Quick Links</h4>
                <ul className="space-y-2 text-slate-600">
                  {showProducts ? (
                    <li>
                      <Link href="/products" className="hover:text-teal-700 transition-colors">
                        Shop rice
                      </Link>
                    </li>
                  ) : null}
                  {showAbout ? (
                    <li>
                      <Link href="/about" className="hover:text-teal-700 transition-colors">
                        {`About ${brandName || 'us'}`}
                      </Link>
                    </li>
                  ) : null}
                  {showCart ? (
                    <li>
                      <Link href="/cart" className="hover:text-teal-700 transition-colors">
                        Shopping Cart
                      </Link>
                    </li>
                  ) : null}
                </ul>
              </div>
            ) : null}
            {showSupport ? (
              <div className="min-w-0">
                <h4 className="font-semibold mb-4 text-slate-900">Support</h4>
                <ul className="space-y-2 text-slate-600">
                  {showHelp ? (
                    <li>
                      <Link href="/help" className="hover:text-teal-700 transition-colors">
                        Help Center
                      </Link>
                    </li>
                  ) : null}
                  <li>
                    <Link href="/track-order" className="hover:text-teal-700 transition-colors">
                      Track order
                    </Link>
                  </li>
                  {showContact ? (
                    <li>
                      <Link href="/contact" className="hover:text-teal-700 transition-colors">
                        Contact Us
                      </Link>
                    </li>
                  ) : null}
                  {showTerms ? (
                    <li>
                      <Link href="/terms" className="hover:text-teal-700 transition-colors">
                        Terms & Conditions
                      </Link>
                    </li>
                  ) : null}
                  {showPrivacy ? (
                    <li>
                      <Link href="/privacy" className="hover:text-teal-700 transition-colors">
                        Privacy Policy
                      </Link>
                    </li>
                  ) : null}
                </ul>
              </div>
            ) : null}
            {showConnect ? (
              <div className="min-w-0">
                <h4 className="font-semibold mb-4 text-slate-900">Connect</h4>
                <ul className="space-y-2 text-slate-600">
                  <li>
                    <Link href="/contact" className="hover:text-teal-700 transition-colors">
                      Contact {brandName || 'us'}
                    </Link>
                  </li>
                  <ChatOrderConnectLinks />
                </ul>
              </div>
            ) : null}
          </div>
          <div className="mt-8 pt-8 border-t border-slate-200">
            <PaymentMethods settings={paymentSettings} />
            <div className="mt-6 text-center text-slate-500">
              <p>
                &copy; {new Date().getFullYear()} {brandName || 'Tillwise'}
                {paymentSettings?.paymentProviderDisplayName
                  ? ` · Payments via ${paymentSettings.paymentProviderDisplayName}`
                  : ''}
                {paymentSettings?.codEnabled ? ' · COD' : ''}
              </p>
              <div className="mt-2">
                <VersionInfo />
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* Scroll to Top Button */}
      <ScrollToTop />

      {isCustomerStorefront && (
        <span className="sr-only" aria-live="polite" aria-atomic="true">
          {itemCount > 0 ? `${itemCount} items in cart` : 'Cart is empty'}
        </span>
      )}
      {isCustomerStorefront && <MobileBottomNav />}
      {isCustomerStorefront && <CartDrawer />}
      {showHelpChatbot && storefrontSettings && (
        <Chatbot
          inputPlaceholder={storefrontSettings.helpComposerPlaceholder}
          welcomeHeadline={storefrontSettings.helpComposerHeadline}
        />
      )}
    </div>
  );
};
