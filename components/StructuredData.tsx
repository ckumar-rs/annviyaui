import Head from 'next/head';
import { useRouter } from 'next/router';
import { useStoreBrand } from '@/context/StoreBrandContext';
import { absoluteUrl, getSiteUrl } from '@/lib/siteUrl';

interface StructuredDataProps {
  type?: 'Organization' | 'WebSite' | 'Product' | 'BreadcrumbList' | 'FAQPage';
  data?: Record<string, unknown> | null;
}

export const StructuredData: React.FC<StructuredDataProps> = ({
  type = 'Organization',
  data,
}) => {
  const router = useRouter();
  const { storeName, logoUrl } = useStoreBrand();
  const siteUrl = getSiteUrl();
  const brand = storeName.trim();
  if (!brand && (type === 'Organization' || type === 'WebSite') && !data) {
    return null;
  }

  const logo = logoUrl
    ? logoUrl.startsWith('http')
      ? logoUrl
      : absoluteUrl(logoUrl)
    : absoluteUrl('/icons/icon-512x512.png');

  const getStructuredData = () => {
    switch (type) {
      case 'Organization':
        return (
          data || {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: brand,
            url: siteUrl,
            logo,
            description: `${brand} is a Contrivya rice brand. Shop Basmati, Daily, Natural, Heritage, and Select packs, or order on WhatsApp, Facebook, and Instagram.`,
            brand: { '@type': 'Brand', name: brand },
          }
        );

      case 'WebSite':
        return (
          data || {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: brand,
            url: siteUrl,
            description: `${brand} rice catalog, chat ordering, and checkout.`,
            publisher: { '@type': 'Organization', name: brand, url: siteUrl },
            potentialAction: {
              '@type': 'SearchAction',
              target: {
                '@type': 'EntryPoint',
                urlTemplate: `${siteUrl}/products?search={search_term_string}`,
              },
              'query-input': 'required name=search_term_string',
            },
          }
        );

      case 'Product':
      case 'BreadcrumbList':
      case 'FAQPage':
        return data || null;

      default:
        return null;
    }
  };

  const structuredData = getStructuredData();
  if (!structuredData) return null;

  return (
    <Head>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        key={`ld-${type}-${router.asPath}`}
      />
    </Head>
  );
};
