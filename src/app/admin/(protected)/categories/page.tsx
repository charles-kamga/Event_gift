import { CategoriesManager } from '@/components/admin/CategoriesManager';
import { adminService } from '@/modules/admin/admin.service';

export const dynamic = 'force-dynamic';

export default async function AdminCategoriesPage() {
  const data = await adminService.getDashboardData();

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-night sm:text-3xl">
          Catégories
        </h1>
        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted sm:text-sm">
          Organisez les univers de la boutique et leur ordre d&apos;apparition.
        </p>
      </header>

      <CategoriesManager categories={data.categories} />
    </div>
  );
}
