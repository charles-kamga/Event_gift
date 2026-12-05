'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Check,
  ImagePlus,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  createProductAction,
  deleteProductAction,
  updateProductAction,
} from '@/modules/admin/admin.actions';
import { formatXAF } from '@/shared/domain/money-xaf';
import {
  PRODUCT_SIZE_TIERS,
  PRODUCT_SIZE_TIER_LABELS,
  type ProductSizeTier,
} from '@/shared/domain/packaging-matrix';
import type { CategoryDTO, ProductDTO } from '@/shared/types/commerce';
import { WebpUploader } from './WebpUploader';

interface ProductsManagerProps {
  products: ProductDTO[];
  categories: CategoryDTO[];
}

interface Feedback {
  type: 'success' | 'error';
  message: string;
}

export function ProductsManager({ products, categories }: ProductsManagerProps) {
  const router = useRouter();
  const [editing, setEditing] = useState<ProductDTO | 'new' | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory =
        categoryFilter === 'all' || product.categoryId === categoryFilter;
      const matchesTerm =
        !term ||
        product.name.toLowerCase().includes(term) ||
        product.description.toLowerCase().includes(term);
      return matchesCategory && matchesTerm;
    });
  }, [products, search, categoryFilter]);

  async function toggleActive(product: ProductDTO) {
    setPendingId(product.id);
    setFeedback(null);
    const result = await updateProductAction({
      id: product.id,
      isActive: !product.isActive,
    });
    if (result.ok) {
      setFeedback({ type: 'success', message: result.message });
      router.refresh();
    } else {
      setFeedback({ type: 'error', message: result.error });
    }
    setPendingId(null);
  }

  async function remove(product: ProductDTO) {
    if (
      !window.confirm(
        `Supprimer « ${product.name} » du catalogue ? Cette action est définitive si le produit n'a jamais été commandé.`
      )
    ) {
      return;
    }
    setPendingId(product.id);
    setFeedback(null);
    const result = await deleteProductAction({ id: product.id });
    if (result.ok) {
      setFeedback({ type: 'success', message: result.message });
      router.refresh();
    } else {
      setFeedback({ type: 'error', message: result.error });
    }
    setPendingId(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row">
          <div className="relative flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Rechercher un produit…"
              className="field pl-10"
              aria-label="Rechercher un produit"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className="field sm:max-w-[220px]"
            aria-label="Filtrer par catégorie"
          >
            <option value="all">Toutes les catégories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setEditing('new')}
          className="btn btn-primary btn-md"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nouveau produit
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {editing && (
        <ProductForm
          product={editing === 'new' ? null : editing}
          categories={categories}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setFeedback({ type: 'success', message });
            setEditing(null);
            router.refresh();
          }}
        />
      )}

      {filtered.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-night/5 text-night">
            <Package className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="font-serif text-xl font-semibold text-ink">Aucun produit</p>
          <p className="max-w-sm text-sm text-muted">
            Ajustez la recherche ou créez votre premier article.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((product) => (
            <li key={product.id} className="card flex items-center gap-4 p-4">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-surface">
                {product.imagePath ? (
                  <img
                    src={product.imagePath}
                    alt={product.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-night/20">
                    <ImagePlus className="h-6 w-6" aria-hidden="true" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="line-clamp-2 font-medium leading-snug text-ink">
                    {product.name}
                  </p>
                  {!product.isActive && (
                    <span className="badge bg-zinc-100 text-zinc-600">Inactif</span>
                  )}
                  {product.isFeatured && (
                    <span className="badge bg-gold-pale text-gold">À la une</span>
                  )}
                  {product.isWeddingGift && (
                    <span className="badge bg-night/10 text-night">Cadeau</span>
                  )}
                  {product.isFragile && (
                    <span className="badge bg-rose-50 text-rose-700">Fragile</span>
                  )}
                </div>
                <p className="mt-1 text-xs text-muted">
                  {product.categoryName ?? 'Sans catégorie'} ·{' '}
                  {PRODUCT_SIZE_TIER_LABELS[product.sizeTier]}
                </p>
                <p className="mt-1 text-sm font-semibold text-night">
                  {formatXAF(product.unitPriceXaf)}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => void toggleActive(product)}
                  disabled={pendingId === product.id}
                  className="btn btn-ghost btn-sm"
                  title={product.isActive ? 'Désactiver' : 'Activer'}
                >
                  {pendingId === product.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(product)}
                  className="btn btn-ghost btn-sm"
                  title="Modifier"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => void remove(product)}
                  disabled={pendingId === product.id}
                  className="btn btn-ghost btn-sm text-rose-600 hover:bg-rose-50"
                  title="Supprimer"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ProductForm({
  product,
  categories,
  onClose,
  onSaved,
}: {
  product: ProductDTO | null;
  categories: CategoryDTO[];
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [categoryId, setCategoryId] = useState(
    product?.categoryId ?? categories[0]?.id ?? ''
  );
  const [name, setName] = useState(product?.name ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [price, setPrice] = useState(String(product?.unitPriceXaf ?? ''));
  const [sizeTier, setSizeTier] = useState<ProductSizeTier>(product?.sizeTier ?? 'MEDIUM');
  const [imagePath, setImagePath] = useState<string | null>(product?.imagePath ?? null);
  const [isFragile, setIsFragile] = useState(product?.isFragile ?? false);
  const [isWeddingGift, setIsWeddingGift] = useState(product?.isWeddingGift ?? false);
  const [isFeatured, setIsFeatured] = useState(product?.isFeatured ?? false);
  const [isActive, setIsActive] = useState(product?.isActive ?? true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const priceXaf = Number.parseInt(price, 10);
    if (!Number.isInteger(priceXaf) || priceXaf < 0) {
      setError('Le prix doit être un entier FCFA positif.');
      return;
    }
    if (!categoryId) {
      setError('Veuillez choisir une catégorie.');
      return;
    }

    setIsSaving(true);
    const payload = {
      categoryId,
      name: name.trim(),
      description: description.trim(),
      unitPriceXaf: priceXaf,
      sizeTier,
      imagePath,
      isFragile,
      isWeddingGift,
      isFeatured,
      isActive,
    };

    const result = product
      ? await updateProductAction({ ...payload, id: product.id })
      : await createProductAction(payload);

    setIsSaving(false);

    if (result.ok) {
      onSaved(result.message);
    } else {
      setError(result.error);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-line bg-night px-5 py-3 text-white">
        <p className="font-serif text-lg font-semibold">
          {product ? `Modifier « ${product.name} »` : 'Nouveau produit'}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
          aria-label="Fermer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-2">
        <div className="lg:col-span-2">
          <label htmlFor="product-name" className="label">
            Nom du produit
          </label>
          <input
            id="product-name"
            type="text"
            required
            minLength={2}
            maxLength={140}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="field"
            placeholder="Ex. Machine à café expresso"
          />
        </div>

        <div>
          <label htmlFor="product-category" className="label">
            Catégorie
          </label>
          <select
            id="product-category"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            className="field"
            required
          >
            {categories.length === 0 && <option value="">Aucune catégorie</option>}
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="product-price" className="label">
            Prix unitaire (FCFA)
          </label>
          <input
            id="product-price"
            type="number"
            required
            min={0}
            step={1}
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            className="field tabular-nums"
            placeholder="25000"
          />
        </div>

        <div>
          <label htmlFor="product-tier" className="label">
            Format / dimension
          </label>
          <select
            id="product-tier"
            value={sizeTier}
            onChange={(event) => setSizeTier(event.target.value as ProductSizeTier)}
            className="field"
          >
            {PRODUCT_SIZE_TIERS.map((tier) => (
              <option key={tier} value={tier}>
                {PRODUCT_SIZE_TIER_LABELS[tier]}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="product-description" className="label">
            Description
          </label>
          <textarea
            id="product-description"
            required
            minLength={5}
            maxLength={2000}
            rows={4}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="field resize-none"
            placeholder="Décrivez le produit, sa matière et ce qui le rend unique."
          />
        </div>

        <div className="lg:col-span-2">
          <WebpUploader value={imagePath} onChange={setImagePath} />
        </div>

        <div className="flex flex-wrap gap-4 lg:col-span-2">
          <Toggle label="Actif" checked={isActive} onChange={setIsActive} />
          <Toggle label="À la une" checked={isFeatured} onChange={setIsFeatured} />
          <Toggle
            label="Idée cadeau"
            checked={isWeddingGift}
            onChange={setIsWeddingGift}
          />
          <Toggle label="Fragile" checked={isFragile} onChange={setIsFragile} />
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800 lg:col-span-2"
          >
            {error}
          </p>
        )}
      </div>

      <div className="flex flex-wrap justify-end gap-2 border-t border-line bg-surface/60 px-5 py-4 sm:px-6">
        <button type="button" onClick={onClose} className="btn btn-outline btn-md">
          Annuler
        </button>
        <button type="submit" disabled={isSaving} className="btn btn-primary btn-md">
          {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {product ? 'Enregistrer' : 'Créer le produit'}
        </button>
      </div>
    </form>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 rounded border-line text-night focus:ring-night"
      />
      {label}
    </label>
  );
}
