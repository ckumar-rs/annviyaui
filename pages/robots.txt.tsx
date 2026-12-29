import { GetServerSideProps } from 'next';
import { getSiteUrl } from '@/lib/siteUrl';

export default function RobotsTxt() {
  return null;
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const siteUrl = getSiteUrl();
  const privatePaths = `Disallow: /api/
Disallow: /admin/
Disallow: /platform/
Disallow: /_next/
Disallow: /checkout
Disallow: /cart
Disallow: /orders
Disallow: /order-success
Disallow: /guest-order-success
Disallow: /profile
Disallow: /wishlist
Disallow: /login
Disallow: /register
Disallow: /forgot-password
Disallow: /reset-password`;
  const citationBots = [
    'Googlebot',
    'Bingbot',
    'OAI-SearchBot',
    'ChatGPT-User',
    'PerplexityBot',
    'Claude-SearchBot',
    'Claude-User',
  ];
  const body = `# robots.txt
User-agent: *
Allow: /
${privatePaths}

${citationBots
  .map((bot) => `User-agent: ${bot}\nAllow: /\n${privatePaths}`)
  .join('\n\n')}

# LLM information: ${siteUrl}/llms.txt
Sitemap: ${siteUrl}/sitemap.xml
`;

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.write(body);
  res.end();
  return { props: {} };
};
