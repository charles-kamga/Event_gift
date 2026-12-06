import { ProductsManager } from '@/components/admin/ProductsManager';
import { adminService } from '@/modules/admin/admin.service';

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
  const data = await adminService.getDashboardData();

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-night sm:text-3xl">
          Produits
        </h1>
        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted sm:text-sm">
          Gérez les références, les prix entiers en FCFA, le format d&apos;emballage et les visuels
          WebP.
        </p>
      </header>

      <ProductsManager products={data.products} categories={data.categories} />
    </div>
  );
}
