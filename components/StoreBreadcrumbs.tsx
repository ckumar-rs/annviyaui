import Link from 'next/link';
import { productsListHref } from '@/lib/productRoutes';

type Crumb = { label: string; href?: string };

type Props = {
  items: Crumb[];
};

/** Visible breadcrumbs (JSON-LD stays on the page separately). */
export function StoreBreadcrumbs({ items }: Props) {
  if (items.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm text-slate-500">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${item.label}-${i}`} className="flex min-w-0 items-center gap-1.5">
              {i > 0 && (
                <span className="text-slate-300" aria-hidden>
                  /
                </span>
              )}
              {last || !item.href ? (
                <span className="truncate font-medium text-slate-800" aria-current={last ? 'page' : undefined}>
                  {item.label}
                </span>
              ) : (
                <Link href={item.href} className="truncate transition-colors hover:text-teal-700">
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function productBreadcrumbs(product: { name: string; category?: string }): Crumb[] {
  const crumbs: Crumb[] = [
    { label: 'Home', href: '/' },
    { label: 'Shop rice', href: productsListHref },
  ];
  if (product.category) {
    crumbs.push({
      label: product.category,
      href: `/products?category=${encodeURIComponent(product.category)}`,
    });
  }
  crumbs.push({ label: product.name });
  return crumbs;
}
