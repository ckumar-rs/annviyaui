import { Layout } from '@/components/Layout';
import { SEO } from '@/components/SEO';
import { StructuredData } from '@/components/StructuredData';
import Link from 'next/link';
import { useStoreBrand } from '@/context/StoreBrandContext';
import { getSiteUrl } from '@/lib/siteUrl';

export default function About() {
  const { storeName } = useStoreBrand();
  const brand = storeName.trim() || 'Annviya';

  return (
    <>
      <SEO
        title={`About ${brand} — A Contrivya rice house`}
        description={`${brand} is a Contrivya rice brand. Ann comes from Anna, grain and nourishment. Shop Basmati, Daily, Natural, Heritage, and Select packs.`}
        keywords={`${brand}, about Annviya, Contrivya rice, basmati, Sona Masoori`}
      />
      <StructuredData type="Organization" />
      <StructuredData
        type="BreadcrumbList"
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: getSiteUrl() },
            { '@type': 'ListItem', position: 2, name: `About ${brand}`, item: `${getSiteUrl()}/about` },
          ],
        }}
      />
      <Layout>
        <div className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-stone-50 via-white to-teal-50 py-16 sm:py-20">
          <div className="relative z-10 mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
            <h1 className="font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              About <span className="text-teal-700">{brand}</span>
            </h1>
            <p className="mt-4 text-lg text-slate-600">
              The Essence of Goodness. Every grain, a blessing.
            </p>
          </div>
        </div>

        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-3xl space-y-6 px-4 text-slate-600 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl font-semibold text-slate-900">What is {brand}?</h2>
            <p className="text-lg leading-relaxed text-slate-800">
              {brand} is a house of rice from Contrivya. Ann comes from Anna, Sanskrit for food, grain,
              and nourishment. Viya is drawn from Contrivya, so the house name stays in the brand.
            </p>
            <p className="leading-relaxed">
              The catalog is built around five tables: Basmati for guests, Daily for the weekday pot,
              Natural for wholegrain bowls, Heritage for recipes that already have a name, and Select
              for gifts. Packs run from 1 kg to 25 kg.
            </p>
            <h2 className="font-display text-2xl font-semibold text-slate-900">How can I order?</h2>
            <p className="leading-relaxed">
              Shop the live catalog on this site, order on WhatsApp, Facebook, or Instagram, or open
              the marketplace links for Amazon, Flipkart, Zepto, and Meesho. Checkout supports cash on
              delivery and online payment.
            </p>
            <div className="rounded-2xl border border-teal-700/20 bg-teal-50 px-6 py-5">
              <p className="font-display text-xl font-semibold text-slate-900">
                Consistent. Pure. {brand}.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-4">
              <Link
                href="/products"
                className="inline-flex min-h-[2.75rem] touch-manipulation items-center justify-center rounded-xl bg-teal-700 px-8 py-3.5 text-base font-semibold text-white transition hover:bg-teal-900"
              >
                Shop rice packs
              </Link>
              <Link
                href="/order"
                className="inline-flex min-h-[2.75rem] touch-manipulation items-center justify-center rounded-xl border border-teal-700/40 px-8 py-3.5 text-base font-semibold text-teal-800 transition hover:bg-teal-50"
              >
                Order on chat
              </Link>
            </div>
          </div>
        </section>
      </Layout>
    </>
  );
}
