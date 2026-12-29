import { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminDataList } from '@/components/admin/AdminDataList';
import { AdminStatusCell } from '@/components/admin/AdminActiveStatus';
import { useRequireStoreAdmin } from '@/hooks/useRequireStoreAdmin';
import { categoryService, type StoreCategory } from '@/services/categoryService';
import { notificationService } from '@/services/notificationService';
import { AdminListSkeleton } from '@/components/skeletons/AppSkeletons';
import { adminPageShellClassName } from '@/lib/adminFormStyles';

export default function AdminCategoriesPage() {
  const { ready } = useRequireStoreAdmin();
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setCategories(await categoryService.getAdmin());
    } catch {
      notificationService.error('Failed to load categories');
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    void load();
  }, [ready, load]);

  const toggle = async (row: StoreCategory) => {
    try {
      setTogglingId(row.id);
      await categoryService.setEnabled(row.id, !row.isEnabled);
      notificationService.success(
        row.isEnabled ? `${row.name} is hidden from the storefront` : `${row.name} is visible on the storefront`
      );
      await load();
    } catch {
      notificationService.error('Could not update category visibility');
    } finally {
      setTogglingId(null);
    }
  };

  if (!ready || loading) {
    return (
      <AdminShell>
        <div className="flex justify-center items-center min-h-[40vh]">
          <AdminListSkeleton />
        </div>
      </AdminShell>
    );
  }

  const rows: Array<StoreCategory & { depth: number; parentName?: string }> = [];
  for (const parent of categories) {
    rows.push({ ...parent, depth: 0 });
    for (const child of parent.children || []) {
      rows.push({ ...child, depth: 1, parentName: parent.name });
    }
  }

  return (
    <AdminShell>
      <div className={adminPageShellClassName}>
        <div className="mb-6 min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground break-words">Categories</h1>
          <p className="mt-2 text-sm text-foreground/70 max-w-2xl">
            Enable a category to show it on the storefront. Disable it to hide the category and its products from shoppers.
          </p>
        </div>

        <AdminDataList
          mobile={rows.map((row) => (
            <div
              key={row.id}
              className="rounded-2xl border border-foreground/10 bg-contrast p-4 min-w-0"
            >
              <div className="flex items-start justify-between gap-3 min-w-0">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground break-words">
                    {row.depth ? `${row.parentName} / ${row.name}` : row.name}
                  </p>
                  <p className="text-xs text-foreground/50 mt-1">
                    {row.productCount} product{row.productCount === 1 ? '' : 's'}
                    {row.depth ? ' · subcategory' : ''}
                  </p>
                </div>
                <AdminStatusCell
                  isActive={row.isEnabled}
                  onToggle={() => void toggle(row)}
                  disabled={togglingId === row.id}
                />
              </div>
            </div>
          ))}
          desktop={
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-foreground/60 border-b border-foreground/10">
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Products</th>
                  <th className="px-4 py-3 font-semibold">Storefront</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b border-foreground/5">
                    <td className="px-4 py-3 min-w-0">
                      <p className={`font-medium text-foreground break-words ${row.depth ? 'pl-6' : ''}`}>
                        {row.depth ? row.name : row.name}
                      </p>
                      {row.depth ? (
                        <p className="text-xs text-foreground/50 pl-6">{row.parentName}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{row.productCount}</td>
                    <td className="px-4 py-3">
                      <AdminStatusCell
                        isActive={row.isEnabled}
                        onToggle={() => void toggle(row)}
                        disabled={togglingId === row.id}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          }
        />
      </div>
    </AdminShell>
  );
}
