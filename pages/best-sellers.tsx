import { useEffect, useState } from 'react';
import { Layout } from '@/components/Layout';
import { SEO } from '@/components/SEO';
import { StructuredData } from '@/components/StructuredData';
import { ProductCard } from '@/components/ProductCard';
import { CatalogGridSkeleton } from '@/components/skeletons/AppSkeletons';
import { productService, Product } from '@/services/productService';
import { notificationService } from '@/services/notificationService';
import { useStoreBrand, brandPageTitle } from '@/context/StoreBrandContext';
import { getSiteUrl } from '@/lib/siteUrl';

export default function BestSellers() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const { storeName } = useStoreBrand();
  const siteUrl = getSiteUrl();

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const data = await productService.getBestSellers();
        setProducts(data);
      } catch (error) {
        notificationService.error('Failed to load best sellers');
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  return (
    <>
      <SEO
        title={brandPageTitle('Best-selling rice', storeName)}
        description={`Shop the most popular ${storeName || 'Annviya'} rice packs from the live catalog.`}
        keywords={`${storeName || 'Annviya'} best selling rice, Sona Masoori, basmati`}
      />
      <StructuredData
        type="BreadcrumbList"
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
            { '@type': 'ListItem', position: 2, name: 'Best Sellers', item: `${siteUrl}/best-sellers` },
          ],
        }}
      />
      <Layout>
        <section className="bg-primary pb-8 overflow-x-hidden">
          <div className="page-shell pt-4">
            <div className="mb-4 border-b border-foreground/10 pb-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                Best-selling <span className="text-red-500">rice</span>
              </h1>
            </div>

            {loading ? (
              <CatalogGridSkeleton count={8} />
            ) : products.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-foreground/70">No best sellers available.</p>
              </div>
            ) : (
              <div className="grid grid-auto-fill-lg gap-6 sm:gap-8 items-stretch [&>*]:min-w-0">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </section>
      </Layout>
    </>
  );
}
