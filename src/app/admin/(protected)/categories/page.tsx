import { CategoriesManager } from '@/components/admin/CategoriesManager';
import { adminService } from '@/modules/admin/admin.service';

export const dynamic = 'force-dynamic';

export default async function AdminCategoriesPage() {
  const data = await adminService.getDashboardData();

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">Catalogue</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-night sm:text-4xl">
          Catégories
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Structurez la boutique en univers clairs pour guider vos clients.
        </p>
      </header>

      <CategoriesManager categories={data.categories} />
    </div>
  );
}
