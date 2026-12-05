import { ProductsManager } from '@/components/admin/ProductsManager';
import { adminService } from '@/modules/admin/admin.service';

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
  const data = await adminService.getDashboardData();

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">Catalogue</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-night sm:text-4xl">
          Produits
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Gérez les articles, leurs prix en FCFA, leur format et leur visuel WebP optimisé.
        </p>
      </header>

      <ProductsManager products={data.products} categories={data.categories} />
    </div>
  );
}
