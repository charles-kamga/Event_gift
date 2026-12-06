'use client';

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  ImagePlus,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { PriceDisplay } from '@/components/storefront/PriceDisplay';
import {
  createProductAction,
  deleteProductAction,
  updateProductAction,
} from '@/modules/admin/admin.actions';
import {
  PRODUCT_SIZE_TIERS,
  PRODUCT_SIZE_TIER_LABELS,
  type ProductSizeTier,
} from '@/shared/domain/packaging-matrix';
import { searchInProducts } from '@/shared/domain/product-search';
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
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const byCategory =
      categoryFilter === 'all'
        ? products
        : products.filter((product) => product.categoryId === categoryFilter);

    return search.trim() ? searchInProducts(byCategory, search.trim()) : byCategory;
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
    setConfirmDeleteId(null);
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
    <div className="space-y-4 sm:space-y-5">
      {/* Barre d'outils responsive */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row">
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
              className="field pl-10 pr-10"
              aria-label="Rechercher un produit"
            />
            {search.length > 0 && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-surface-warm hover:text-ink"
                aria-label="Effacer la recherche"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className="field sm:max-w-[230px]"
            aria-label="Filtrer par catégorie"
          >
            <option value="all">Toutes les catégories ({products.length})</option>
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
          className="btn btn-primary btn-md shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nouveau produit
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-error'}`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span className="flex-1">{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold underline-offset-2 hover:underline"
          >
            Fermer
          </button>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="card flex flex-col items-center gap-2.5 p-10 text-center sm:p-12">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-warm text-night">
            <Package className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="text-base font-bold text-ink">Aucun produit trouvé</p>
          <p className="max-w-sm text-xs text-muted sm:text-sm">
            Modifiez la recherche ou ajoutez une nouvelle référence au catalogue.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((product) => {
            const busy = pendingId === product.id;
            const confirmingDelete = confirmDeleteId === product.id;

            return (
              <li
                key={product.id}
                className={`card overflow-hidden transition-opacity ${
                  !product.isActive ? 'opacity-75' : ''
                }`}
              >
                <div className="flex flex-col gap-3.5 p-4 sm:flex-row sm:items-center sm:justify-between">
                  {/* Bloc principal (vignette + infos en pleine largeur mobile : zéro écrasement !) */}
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-surface-warm sm:h-18 sm:w-18">
                      {product.imagePath ? (
                        <img
                          src={product.imagePath}
                          alt={product.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-night/25">
                          <ImagePlus className="h-6 w-6" aria-hidden="true" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-bold leading-snug text-ink sm:text-base">
                        {product.name}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {product.categoryName ?? 'Sans catégorie'} ·{' '}
                        {PRODUCT_SIZE_TIER_LABELS[product.sizeTier]}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <PriceDisplay amountXaf={product.unitPriceXaf} size="sm" />
                        {product.isFeatured && (
                          <span className="badge badge-gold">Sélection</span>
                        )}
                        {product.isWeddingGift && (
                          <span className="badge badge-night">Cadeau</span>
                        )}
                        {product.isFragile && (
                          <span className="badge badge-warning">Fragile</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Barre d'actions séparée sur mobile (cibles ≥ 44px + vrai Switch explicite) */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 sm:shrink-0 sm:border-t-0 sm:pt-0">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={product.isActive}
                      disabled={busy}
                      onClick={() => void toggleActive(product)}
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-xs font-semibold text-ink hover:bg-surface-warm disabled:opacity-50"
                    >
                      <span
                        className={`relative inline-flex h-6 w-10 items-center rounded-full transition-colors ${
                          product.isActive ? 'bg-success' : 'bg-line-strong'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                            product.isActive ? 'translate-x-5' : 'translate-x-1'
                          }`}
                        />
                      </span>
                      <span>{product.isActive ? 'En ligne' : 'Masqué'}</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditing(product)}
                        className="btn btn-outline h-11 px-3.5 text-xs"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Modifier
                      </button>

                      {confirmingDelete ? (
                        <div className="flex items-center gap-1 rounded-full border border-error/30 bg-error-soft px-2.5 py-1">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void remove(product)}
                            className="rounded-full bg-error px-2.5 py-1 text-xs font-bold text-white"
                          >
                            Supprimer
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-1.5 py-1 text-xs font-semibold text-ink"
                          >
                            Non
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirmDeleteId(product.id)}
                          className="btn btn-ghost h-11 w-11 px-0 text-muted hover:bg-error-soft hover:text-error"
                          aria-label={`Supprimer ${product.name}`}
                        >
                          {busy ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Tiroir modal isolé d'édition / création produit */}
      {editing && (
        <ProductFormModal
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
    </div>
  );
}

function ProductFormModal({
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
  const [mounted, setMounted] = useState(false);
  const [categoryId, setCategoryId] = useState(
    product?.categoryId ?? categories[0]?.id ?? ''
  );
  const [name, setName] = useState(product?.name ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [price, setPrice] = useState(String(product?.unitPriceXaf ?? ''));
  const [sizeTier, setSizeTier] = useState<ProductSizeTier | ''>(product?.sizeTier ?? '');
  const [imagePath, setImagePath] = useState<string | null>(product?.imagePath ?? null);
  const [isFragile, setIsFragile] = useState(product?.isFragile ?? false);
  const [isWeddingGift, setIsWeddingGift] = useState(product?.isWeddingGift ?? true);
  const [isFeatured, setIsFeatured] = useState(product?.isFeatured ?? false);
  const [isActive, setIsActive] = useState(product?.isActive ?? true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setMounted(true);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const priceXaf = Number.parseInt(price, 10);
    if (!Number.isInteger(priceXaf) || priceXaf < 0) {
      setError('Le prix doit être un entier FCFA positif (sans décimale).');
      return;
    }
    if (!categoryId) {
      setError('Veuillez choisir une catégorie.');
      return;
    }
    if (!sizeTier) {
      setError('Veuillez préciser la taille du produit.');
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

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-end md:items-stretch"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Fermer le formulaire produit"
        className="fixed inset-0 bg-night-deep/55 backdrop-blur-xs animate-[var(--animate-fade-in)]"
      />

      <form
        onSubmit={handleSubmit}
        className="relative z-10 flex max-h-[94dvh] w-full flex-col rounded-t-3xl bg-paper shadow-2xl animate-[var(--animate-slide-up-sheet)] md:h-full md:max-h-none md:max-w-xl md:rounded-none md:animate-[var(--animate-slide-in-right)]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line bg-night-deep px-5 py-4 text-white">
          <h2 id="product-modal-title" className="truncate text-base font-bold text-white">
            {product ? `Modifier « ${product.name} »` : 'Nouveau produit'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white"
            aria-label="Fermer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          <div>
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
              placeholder="Ex. Machine à café expresso 15 bars"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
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
                placeholder="68000"
              />
            </div>

            <div>
              <label htmlFor="product-tier" className="label">
                Taille du produit
              </label>
              <select
                id="product-tier"
                required
                value={sizeTier}
                onChange={(event) => setSizeTier(event.target.value as ProductSizeTier | '')}
                className="field"
              >
                <option value="">Choisir une taille…</option>
                {PRODUCT_SIZE_TIERS.map((tier) => (
                  <option key={tier} value={tier}>
                    {PRODUCT_SIZE_TIER_LABELS[tier]}
                  </option>
                ))}
              </select>
            </div>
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
              placeholder="Caractéristiques clés, capacité, usages recommandés…"
            />
          </div>

          <WebpUploader value={imagePath} onChange={setImagePath} />

          <div className="grid gap-2.5 sm:grid-cols-2">
            <SwitchOption
              label="Visible en boutique"
              hint="Affiché aux clients"
              checked={isActive}
              onChange={setIsActive}
            />
            <SwitchOption
              label="Sélection accueil"
              hint="Mis en avant sur l’accueil"
              checked={isFeatured}
              onChange={setIsFeatured}
            />
            <SwitchOption
              label="Idée cadeau"
              hint="Inclus dans le filtre événements"
              checked={isWeddingGift}
              onChange={setIsWeddingGift}
            />
            <SwitchOption
              label="Article fragile"
              hint="Bloque l’expédition hors Yaoundé"
              checked={isFragile}
              onChange={setIsFragile}
            />
          </div>

          {error && (
            <p role="alert" className="alert alert-error text-xs">
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-line bg-paper px-5 pt-3.5 pb-safe">
          <button type="button" onClick={onClose} className="btn btn-outline btn-md">
            Annuler
          </button>
          <button type="submit" disabled={isSaving} className="btn btn-primary btn-md">
            {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {product ? 'Enregistrer' : 'Créer le produit'}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
}

function SwitchOption({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`flex min-h-14 items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
        checked ? 'border-night/30 bg-night-soft/60' : 'border-line bg-surface'
      }`}
    >
      <span className="min-w-0">
        <span className="block text-xs font-bold text-ink">{label}</span>
        <span className="block truncate text-[11px] text-muted">{hint}</span>
      </span>
      <span
        className={`relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-night' : 'bg-line-strong'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-1'
          }`}
        />
      </span>
    </button>
  );
}
