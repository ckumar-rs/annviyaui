import Link from 'next/link';
import { Layout } from '@/components/Layout';
import { SEO } from '@/components/SEO';
import { StructuredData } from '@/components/StructuredData';
import { useStoreBrand } from '@/context/StoreBrandContext';

export default function Terms() {
  const { storeName } = useStoreBrand();
  const brand = storeName.trim() || 'Annviya';

  return (
    <>
      <SEO
        title={`Terms and Conditions — ${brand}`}
        description={`Terms for shopping ${brand} rice and using the ${brand} storefront.`}
        keywords={`${brand} terms, rice store terms, order terms`}
      />
      <StructuredData type="WebSite" />
      <Layout>
        <div className="bg-primary py-20 relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-30"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(13, 148, 136, 0.12) 0%, transparent 70%)',
            }}
          />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="text-4xl sm:text-5xl font-bold text-foreground mb-4">
              Terms and Conditions
            </h1>
            <p className="text-xl text-foreground/80">
              Shopping {brand} rice on this storefront
            </p>
          </div>
        </div>

        <section className="py-24 md:py-32 bg-primary relative overflow-hidden">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="prose prose-lg max-w-none">
              <div className="space-y-8 text-foreground/80">
                <div>
                  <p className="text-sm text-foreground/70 mb-2">{brand}</p>
                  <p className="text-sm text-foreground/70 mb-6">
                    Effective Date: February 28, 2026
                  </p>
                </div>

                <div>
                  <h2 className="text-2xl font-semibold text-foreground mb-4">1. Overview</h2>
                  <p className="leading-relaxed mb-4">
                    These terms cover shopping {brand} rice on this website, including catalog
                    browsing, checkout, chat orders, and account use. By placing an order or creating
                    an account, you agree to these terms.
                  </p>
                  <p className="leading-relaxed">
                    We may update these terms. Continued use after posting changes means you accept
                    the revised terms.
                  </p>
                </div>

                <div>
                  <h2 className="text-2xl font-semibold text-foreground mb-4">2. Products and orders</h2>
                  <ul className="list-disc list-inside space-y-2 ml-4">
                    <li>
                      {brand} sells rice packs, including Basmati, Daily, Natural, Heritage, and
                      Select collections, in sizes shown on each product page.
                    </li>
                    <li>
                      Product names, pack sizes, images, prices, and stock can change. The price
                      confirmed at checkout is the price for that order.
                    </li>
                    <li>
                      You can order on this website, or on WhatsApp, Facebook, or Instagram when chat
                      ordering is enabled. Marketplace listings on Amazon, Flipkart, Zepto, or Meesho
                      follow those platforms&apos; checkout rules.
                    </li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-2xl font-semibold text-foreground mb-4">3. Payment</h2>
                  <ul className="list-disc list-inside space-y-2 ml-4">
                    <li>Prices display in the store currency configured for this shop.</li>
                    <li>
                      Checkout may offer online payment and cash on delivery, depending on store
                      settings and the delivery address.
                    </li>
                    <li>Online payments are processed by the configured payment provider.</li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-2xl font-semibold text-foreground mb-4">
                    4. Delivery, cancellations, and returns
                  </h2>
                  <ul className="list-disc list-inside space-y-2 ml-4">
                    <li>Delivery coverage and timing are confirmed for the address entered at checkout.</li>
                    <li>
                      You can modify or cancel an order within 24 hours of placement when the order
                      has not shipped. After that, contact the store.
                    </li>
                    <li>
                      Returns follow the Help Center policy for unused packs in original packaging.
                      Damaged or incorrect packs should be reported with photos.
                    </li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-2xl font-semibold text-foreground mb-4">5. Acceptable use</h2>
                  <p className="leading-relaxed">
                    You may not abuse the storefront, attempt unauthorized access, or use the site
                    for unlawful activity. We may suspend accounts that violate these terms or
                    applicable law.
                  </p>
                </div>

                <div>
                  <h2 className="text-2xl font-semibold text-foreground mb-4">6. Intellectual property</h2>
                  <p className="leading-relaxed">
                    {brand} names, logos, pack artwork, and site content belong to {brand} or its
                    licensors. You may not copy them for commercial use without permission.
                  </p>
                </div>

                <div>
                  <h2 className="text-2xl font-semibold text-foreground mb-4">7. Limitation of liability</h2>
                  <p className="leading-relaxed">
                    To the fullest extent permitted by law, {brand} is not liable for indirect,
                    incidental, or consequential damages arising from use of this storefront. Liability
                    for a paid order is limited to the amount paid for that order.
                  </p>
                </div>

                <div>
                  <h2 className="text-2xl font-semibold text-foreground mb-4">8. Privacy</h2>
                  <p className="leading-relaxed">
                    Personal data is handled as described in our{' '}
                    <Link href="/privacy" className="text-button hover:underline">
                      Privacy Policy
                    </Link>
                    .
                  </p>
                </div>

                <div>
                  <h2 className="text-2xl font-semibold text-foreground mb-4">9. Contact</h2>
                  <p className="leading-relaxed">
                    Questions about these terms:{' '}
                    <Link href="/contact" className="text-button hover:underline">
                      Contact {brand}
                    </Link>
                    .
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </Layout>
    </>
  );
}
