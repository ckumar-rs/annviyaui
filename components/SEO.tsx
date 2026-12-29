import Head from 'next/head';
import { useRouter } from 'next/router';
import { useStoreBrand } from '@/context/StoreBrandContext';
import { absoluteUrl, canonicalPath, getSiteUrl } from '@/lib/siteUrl';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  type?: string;
  noindex?: boolean;
  nofollow?: boolean;
  canonical?: string;
}

const defaultImage = '/brand/annviya-site/og.jpg';

export const SEO: React.FC<SEOProps> = ({
  title,
  description,
  keywords,
  image = defaultImage,
  type = 'website',
  noindex = false,
  nofollow = false,
  canonical,
}) => {
  const router = useRouter();
  const { storeName } = useStoreBrand();
  const brand = storeName.trim();
  const siteUrl = getSiteUrl();

  const resolvedTitle = title?.trim() || (brand ? `${brand} — The Essence of Goodness` : 'Store');
  const resolvedDescription =
    description?.trim() ||
    (brand
      ? `${brand} rice from Contrivya. Shop Basmati, Daily, Natural, Heritage, and Select packs online or order on chat.`
      : 'Shop the live catalog and check out securely.');
  const resolvedKeywords =
    keywords?.trim() ||
    (brand ? `${brand}, rice, basmati, Sona Masoori, Contrivya` : 'ecommerce, online store, catalog');

  const pathOnly = canonicalPath(router.asPath).split('?')[0] || '/';
  const currentUrl = canonical || absoluteUrl(pathOnly);
  const imageUrl = image.startsWith('http') ? image : absoluteUrl(image);
  const robots = `${noindex ? 'noindex' : 'index'}, ${nofollow ? 'nofollow' : 'follow'}`;

  return (
    <Head>
      <title key="title">{resolvedTitle}</title>
      <meta key="title-meta" name="title" content={resolvedTitle} />
      <meta key="description" name="description" content={resolvedDescription} />
      <meta key="keywords" name="keywords" content={resolvedKeywords} />
      {brand ? <meta key="author" name="author" content={brand} /> : null}
      <meta key="robots" name="robots" content={robots} />
      <meta key="language" name="language" content="English" />

      <link key="canonical" rel="canonical" href={currentUrl} />

      <meta key="og:type" property="og:type" content={type} />
      <meta key="og:url" property="og:url" content={currentUrl} />
      <meta key="og:title" property="og:title" content={resolvedTitle} />
      <meta key="og:description" property="og:description" content={resolvedDescription} />
      <meta key="og:image" property="og:image" content={imageUrl} />
      <meta key="og:image:alt" property="og:image:alt" content={resolvedTitle} />
      {brand ? <meta key="og:site_name" property="og:site_name" content={brand} /> : null}
      <meta key="og:locale" property="og:locale" content="en_IN" />

      <meta key="twitter:card" name="twitter:card" content="summary_large_image" />
      <meta key="twitter:url" name="twitter:url" content={currentUrl} />
      <meta key="twitter:title" name="twitter:title" content={resolvedTitle} />
      <meta key="twitter:description" name="twitter:description" content={resolvedDescription} />
      <meta key="twitter:image" name="twitter:image" content={imageUrl} />

      <meta key="viewport" name="viewport" content="width=device-width, initial-scale=1.0" />
      <link key="llms" rel="alternate" type="text/plain" href={`${siteUrl}/llms.txt`} title="LLM information" />
    </Head>
  );
};
