'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Gift,
  Loader2,
  Package,
  Plus,
  Search,
  Star,
  Trash2,
  X,
  ChevronDown,
} from 'lucide-react';
import {
  createProductAction,
  deleteProductAction,
  updateProductAction,
} from '@/modules/admin/admin.actions';
import { slugifyProductName } from '@/modules/admin/admin-schemas';
import { formatXAF } from '@/shared/domain/money-xaf';
import {
  PRODUCT_SIZE_TIERS,
  PRODUCT_SIZE_TIER_LABELS,
  type ProductSizeTier,
} from '@/shared/domain/packaging-matrix';
import type { CategoryDTO, ProductDTO } from '@/shared/types/commerce';
import { CategoriesManagerPanel } from './CategoriesManagerPanel';
import { ImageWebpUploader } from './ImageWebpUploader';

interface ProductsManagerProps {
  initialProducts: ProductDTO[];
  categories: CategoryDTO[];
}

interface ProductFormState {
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  unitPriceXaf: string;
  sizeTier: ProductSizeTier;
  isFragile: boolean;
  imagePath: string | null;
  isWeddingGift: boolean;
  isFeatured: boolean;
  isActive: boolean;
}

function makeEmptyFormState(categories: CategoryDTO[]): ProductFormState {
  return {
    categoryId: categories[0]?.id ?? '',
    name: '',
    slug: '',
    description: '',
    unitPriceXaf: '25000',
    sizeTier: 'MEDIUM',
    isFragile: false,
    imagePath: null,
    isWeddingGift: true,
    isFeatured: false,
    isActive: true,
  };
}

function formStateFromProduct(product: ProductDTO): ProductFormState {
  return {
    categoryId: product.categoryId,
    name: product.name,
    slug: product.slug,
    description: product.description,
    unitPriceXaf: String(product.unitPriceXaf),
    sizeTier: product.sizeTier,
    isFragile: product.isFragile,
    imagePath: product.imagePath,
    isWeddingGift: product.isWeddingGift,
    isFeatured: product.isFeatured,
    isActive: product.isActive,
  };
}

function parseNonNegativeInt(raw: string): number | null {
  const cleaned = raw.replace(/\s+/g, '');
  if (!/^\d+$/.test(cleaned)) return null;
  const parsed = Number.parseInt(cleaned, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 0) return null;
  return parsed;
}

export function ProductsManager({
  initialProducts,
  categories: initialCategories,
}: ProductsManagerProps) {
  const router = useRouter();
  const [products, setProducts] = useState<ProductDTO[]>(initialProducts);
  const [categories, setCategories] = useState<CategoryDTO[]>(initialCategories);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState<ProductFormState>(() =>
    makeEmptyFormState(initialCategories)
  );
  const [editForm, setEditForm] = useState<ProductFormState | null>(null);
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      if (categoryFilter !== 'all' && product.categoryId !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.slug.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q) ||
        (product.categoryName?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [products, categoryFilter, searchQuery]);

  function openEditModal(product: ProductDTO) {
    setFeedback(null);
    setShowCreateForm(false);
    setEditingProductId(product.id);
    setEditForm(formStateFromProduct(product));
  }

  function closeEditModal() {
    setEditingProductId(null);
    setEditForm(null);
  }

  function handleToggleActive(product: ProductDTO) {
    setFeedback(null);
    setBusyProductId(product.id);
    startTransition(async () => {
      try {
        const result = await updateProductAction({
          id: product.id,
          isActive: !product.isActive,
        });
        if (!result.ok) {
          setFeedback({ type: 'error', text: result.error });
          return;
        }
        setProducts((prev) =>
          prev.map((item) => (item.id === result.data.id ? result.data : item))
        );
        setFeedback({
          type: 'success',
          text: result.data.isActive
            ? `Produit « ${result.data.name} » réactivé en vitrine.`
            : `Produit « ${result.data.name} » masqué de la vitrine.`,
        });
        router.refresh();
      } finally {
        setBusyProductId(null);
      }
    });
  }

  function handleDeleteProduct(product: ProductDTO) {
    const confirmed = window.confirm(
      `Supprimer « ${product.name} » ? S'il est déjà référencé par des commandes passées, il sera automatiquement désactivé sans perte d'historique.`
    );
    if (!confirmed) return;

    setFeedback(null);
    setBusyProductId(product.id);
    startTransition(async () => {
      try {
        const result = await deleteProductAction({ id: product.id });
        if (!result.ok) {
          setFeedback({ type: 'error', text: result.error });
          return;
        }
        if (result.data.softDeactivated) {
          setProducts((prev) =>
            prev.map((item) =>
              item.id === product.id ? { ...item, isActive: false } : item
            )
          );
        } else {
          setProducts((prev) => prev.filter((item) => item.id !== product.id));
        }
        if (editingProductId === product.id) {
          closeEditModal();
        }
        setFeedback({ type: 'success', text: result.message });
        router.refresh();
      } finally {
        setBusyProductId(null);
      }
    });
  }

  function handleCreateSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    const parsedPrice = parseNonNegativeInt(createForm.unitPriceXaf);
    if (parsedPrice === null) {
      setFeedback({
        type: 'error',
        text: 'Le prix FCFA doit être un entier positif ou nul.',
      });
      return;
    }

    startTransition(async () => {
      const result = await createProductAction({
        categoryId: createForm.categoryId,
        name: createForm.name,
        slug: createForm.slug || undefined,
        description: createForm.description,
        unitPriceXaf: parsedPrice,
        sizeTier: createForm.sizeTier,
        isFragile: createForm.isFragile,
        imagePath: createForm.imagePath,
        isWeddingGift: createForm.isWeddingGift,
        isFeatured: createForm.isFeatured,
        isActive: createForm.isActive,
      });

      if (!result.ok) {
        setFeedback({ type: 'error', text: result.error });
        return;
      }

      setProducts((prev) => [result.data, ...prev]);
      setCreateForm(makeEmptyFormState(categories));
      setShowCreateForm(false);
      setFeedback({ type: 'success', text: result.message });
      router.refresh();
    });
  }

  function handleEditSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingProductId || !editForm) return;
    setFeedback(null);

    const parsedPrice = parseNonNegativeInt(editForm.unitPriceXaf);
    if (parsedPrice === null) {
      setFeedback({
        type: 'error',
        text: 'Le prix FCFA doit être un entier positif ou nul.',
      });
      return;
    }

    setBusyProductId(editingProductId);
    startTransition(async () => {
      try {
        const result = await updateProductAction({
          id: editingProductId,
          categoryId: editForm.categoryId,
          name: editForm.name,
          slug: editForm.slug || slugifyProductName(editForm.name),
          description: editForm.description,
          unitPriceXaf: parsedPrice,
          sizeTier: editForm.sizeTier,
          isFragile: editForm.isFragile,
          imagePath: editForm.imagePath,
          isWeddingGift: editForm.isWeddingGift,
          isFeatured: editForm.isFeatured,
          isActive: editForm.isActive,
        });

        if (!result.ok) {
          setFeedback({ type: 'error', text: result.error });
          return;
        }

        setProducts((prev) =>
          prev.map((item) => (item.id === result.data.id ? result.data : item))
        );
        closeEditModal();
        setFeedback({ type: 'success', text: result.message });
        router.refresh();
      } finally {
        setBusyProductId(null);
      }
    });
  }

  const createPricePreview = parseNonNegativeInt(createForm.unitPriceXaf);

  return (
    <section id="produits" className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-ink">
            Gestion du Catalogue &amp; Gabarits
          </h2>
          <p className="text-sm text-ink-muted">
            Gabarit emballage (<code className="px-1.5 py-0.5 text-xs bg-surface rounded font-mono">SMALL / MEDIUM / LARGE</code>) et flag « Fragile » pour
            restreindre la livraison à Yaoundé.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFeedback(null);
            closeEditModal();
            setShowCreateForm((prev) => !prev);
          }}
          className="btn btn-primary gap-2 shrink-0"
        >
          {showCreateForm ? (
            <>
              <X className="h-4 w-4" aria-hidden="true" />
              Fermer le formulaire
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nouveau produit
            </>
          )}
        </button>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium animate-fade-in ${
            feedback.type === 'success'
              ? 'border-success-border bg-success-bg text-success'
              : 'border-error-border bg-error-bg text-error'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <CategoriesManagerPanel
        categories={categories}
        products={products}
        onCategoriesChange={(nextCategories) => {
          setCategories(nextCategories);
          setProducts((prev) =>
            prev.map((prod) => {
              const matched = nextCategories.find((c) => c.id === prod.categoryId);
              return matched
                ? { ...prod, categoryName: matched.name, categorySlug: matched.slug }
                : prod;
            })
          );
          setCreateForm((prev) => ({
            ...prev,
            categoryId: nextCategories.some((c) => c.id === prev.categoryId)
              ? prev.categoryId
              : (nextCategories[0]?.id ?? ''),
          }));
          if (categoryFilter !== 'all' && !nextCategories.some((c) => c.id === categoryFilter)) {
            setCategoryFilter('all');
          }
        }}
        onFeedback={setFeedback}
      />

      {/* Create Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="form-section-accent animate-slide-up"
        >
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h3 className="text-base font-bold text-brand-night">
                Ajouter un article au catalogue
              </h3>
              <p className="text-xs text-ink-muted">
                Visuel compressé en WebP ≤ 200 Ko.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="icon-btn-ghost"
              aria-label="Fermer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="create-name" className="label">
                Nom du produit <span className="text-error">*</span>
              </label>
              <input
                id="create-name"
                type="text"
                required
                value={createForm.name}
                onChange={(e) =>
                  setCreateForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Ex. Robot Pâtissier Multifonction 1200W"
                className="input"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="create-category" className="label">
                Catégorie <span className="text-error">*</span>
              </label>
              <select
                id="create-category"
                required
                value={createForm.categoryId}
                onChange={(e) =>
                  setCreateForm((prev) => ({ ...prev, categoryId: e.target.value }))
                }
                className="input"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="create-price" className="label">
                Prix unitaire (FCFA entier) <span className="text-error">*</span>
              </label>
              <input
                id="create-price"
                type="number"
                min={0}
                step={1}
                required
                value={createForm.unitPriceXaf}
                onChange={(e) =>
                  setCreateForm((prev) => ({ ...prev, unitPriceXaf: e.target.value }))
                }
                className="input"
              />
              {createPricePreview !== null && (
                <p className="input-hint font-medium text-brand-night">
                  Affiché : {formatXAF(createPricePreview)}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="create-tier" className="label">
                Dimension emballage <span className="text-error">*</span>
              </label>
              <select
                id="create-tier"
                value={createForm.sizeTier}
                onChange={(e) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    sizeTier: e.target.value as ProductSizeTier,
                  }))
                }
                className="input"
              >
                {PRODUCT_SIZE_TIERS.map((tier) => (
                  <option key={tier} value={tier}>
                    {PRODUCT_SIZE_TIER_LABELS[tier]} ({tier})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="create-description" className="label">
              Description commerciale <span className="text-error">*</span>
            </label>
            <textarea
              id="create-description"
              rows={3}
              required
              value={createForm.description}
              onChange={(e) =>
                setCreateForm((prev) => ({ ...prev, description: e.target.value }))
              }
              className="input"
            />
          </div>

          <ImageWebpUploader
            value={createForm.imagePath}
            onChange={(nextPath) =>
              setCreateForm((prev) => ({ ...prev, imagePath: nextPath }))
            }
            folder="products"
            filenameHint={createForm.name || 'produit'}
            label="Photo du produit (compressée en WebP ≤ 200 Ko)"
            disabled={isPending}
          />

          <div className="flex flex-wrap gap-5 pt-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-error">
              <input
                type="checkbox"
                checked={createForm.isFragile}
                onChange={(e) =>
                  setCreateForm((prev) => ({ ...prev, isFragile: e.target.checked }))
                }
                className="h-4 w-4 rounded border-border text-error"
              />
              Article fragile (livraison Yaoundé uniquement)
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink-muted">
              <input
                type="checkbox"
                checked={createForm.isWeddingGift}
                onChange={(e) =>
                  setCreateForm((prev) => ({ ...prev, isWeddingGift: e.target.checked }))
                }
                className="h-4 w-4 rounded border-border text-brand-gold"
              />
              Recommandé en idée cadeau d'événement
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink-muted">
              <input
                type="checkbox"
                checked={createForm.isFeatured}
                onChange={(e) =>
                  setCreateForm((prev) => ({ ...prev, isFeatured: e.target.checked }))
                }
                className="h-4 w-4 rounded border-border text-brand-night"
              />
              Mettre en vedette sur l'accueil
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink-muted">
              <input
                type="checkbox"
                checked={createForm.isActive}
                onChange={(e) =>
                  setCreateForm((prev) => ({ ...prev, isActive: e.target.checked }))
                }
                className="h-4 w-4 rounded border-border text-brand-night"
              />
              Visible en vitrine
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="btn btn-secondary"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="btn btn-primary gap-2"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Enregistrer le produit
            </button>
          </div>
        </form>
      )}

      {/* Edit Form */}
      {editingProductId && editForm && (
        <form
          onSubmit={handleEditSubmit}
          className="form-section-gold animate-slide-up"
        >
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h3 className="text-base font-bold text-ink">
                Modifier « {editForm.name} »
              </h3>
              <p className="text-xs text-ink-muted">
                Les commandes déjà enregistrées conservent leurs prix et dimensions figés.
              </p>
            </div>
            <button
              type="button"
              onClick={closeEditModal}
              className="icon-btn-ghost"
              aria-label="Fermer l'édition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="edit-name" className="label">
                Nom du produit <span className="text-error">*</span>
              </label>
              <input
                id="edit-name"
                type="text"
                required
                value={editForm.name}
                onChange={(e) =>
                  setEditForm((prev) => (prev ? { ...prev, name: e.target.value } : prev))
                }
                className="input"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-category" className="label">
                Catégorie <span className="text-error">*</span>
              </label>
              <select
                id="edit-category"
                required
                value={editForm.categoryId}
                onChange={(e) =>
                  setEditForm((prev) =>
                    prev ? { ...prev, categoryId: e.target.value } : prev
                  )
                }
                className="input"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-price" className="label">
                Prix unitaire (FCFA entier) <span className="text-error">*</span>
              </label>
              <input
                id="edit-price"
                type="number"
                min={0}
                step={1}
                required
                value={editForm.unitPriceXaf}
                onChange={(e) =>
                  setEditForm((prev) =>
                    prev ? { ...prev, unitPriceXaf: e.target.value } : prev
                  )
                }
                className="input"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-tier" className="label">
                Dimension emballage <span className="text-error">*</span>
              </label>
              <select
                id="edit-tier"
                value={editForm.sizeTier}
                onChange={(e) =>
                  setEditForm((prev) =>
                    prev ? { ...prev, sizeTier: e.target.value as ProductSizeTier } : prev
                  )
                }
                className="input"
              >
                {PRODUCT_SIZE_TIERS.map((tier) => (
                  <option key={tier} value={tier}>
                    {PRODUCT_SIZE_TIER_LABELS[tier]} ({tier})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="edit-desc" className="label">
              Description <span className="text-error">*</span>
            </label>
            <textarea
              id="edit-desc"
              rows={3}
              required
              value={editForm.description}
              onChange={(e) =>
                setEditForm((prev) =>
                  prev ? { ...prev, description: e.target.value } : prev
                )
              }
              className="input"
            />
          </div>

          <ImageWebpUploader
            value={editForm.imagePath}
            onChange={(nextPath) =>
              setEditForm((prev) => (prev ? { ...prev, imagePath: nextPath } : prev))
            }
            folder="products"
            filenameHint={editForm.slug || editForm.name}
            label="Photo du produit (WebP ≤ 200 Ko)"
            disabled={isPending}
          />

          <div className="flex flex-wrap gap-5 pt-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-error">
              <input
                type="checkbox"
                checked={editForm.isFragile}
                onChange={(e) =>
                  setEditForm((prev) =>
                    prev ? { ...prev, isFragile: e.target.checked } : prev
                  )
                }
                className="h-4 w-4 rounded border-border text-error"
              />
              Article fragile (Yaoundé uniquement)
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink-muted">
              <input
                type="checkbox"
                checked={editForm.isWeddingGift}
                onChange={(e) =>
                  setEditForm((prev) =>
                    prev ? { ...prev, isWeddingGift: e.target.checked } : prev
                  )
                }
                className="h-4 w-4 rounded border-border text-brand-gold"
              />
              Idée cadeau d'événement
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink-muted">
              <input
                type="checkbox"
                checked={editForm.isFeatured}
                onChange={(e) =>
                  setEditForm((prev) =>
                    prev ? { ...prev, isFeatured: e.target.checked } : prev
                  )
                }
                className="h-4 w-4 rounded border-border text-brand-night"
              />
              Mis en vedette
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink-muted">
              <input
                type="checkbox"
                checked={editForm.isActive}
                onChange={(e) =>
                  setEditForm((prev) =>
                    prev ? { ...prev, isActive: e.target.checked } : prev
                  )
                }
                className="h-4 w-4 rounded border-border text-brand-night"
              />
              Actif en vitrine
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={closeEditModal}
              className="btn btn-secondary"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="btn btn-primary gap-2"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Enregistrer les modifications
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`btn ${
              categoryFilter === 'all' ? 'btn-primary' : 'btn-secondary'
            } text-xs`}
          >
            Toutes ({products.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`btn text-xs ${
                categoryFilter === cat.id ? 'btn-primary' : 'btn-secondary'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64 search-input-wrapper">
          <Search className="search-icon" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un produit…"
            className="search-input"
          />
        </div>
      </div>

      {/* Products List */}
      <div className="card overflow-hidden">
        <div className="divide-y divide-border/50">
          {filteredProducts.length === 0 ? (
            <div className="empty-state p-10">
              <Package className="empty-state-icon" />
              <h3 className="empty-state-title">
                {products.length === 0
                  ? 'Votre catalogue est encore vide. Ajoutez votre premier produit !'
                  : 'Aucun produit trouvé pour cette recherche.'}
              </h3>
              {products.length === 0 && categories.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setFeedback(null);
                    setShowCreateForm(true);
                  }}
                  className="btn btn-primary btn-sm gap-2"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Ajouter mon premier produit
                </button>
              )}
            </div>
          ) : (
            filteredProducts.map((product) => {
              const isBusy = isPending && busyProductId === product.id;

              return (
                <div
                  key={product.id}
                  className={`flex flex-col gap-4 p-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    product.isActive ? '' : 'bg-surface/50 opacity-80'
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-surface">
                      {product.imagePath ? (
                        <img
                          src={product.imagePath}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package className="h-6 w-6 text-border" aria-hidden="true" />
                      )}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="truncate text-sm font-bold text-ink">
                          {product.name}
                        </h3>
                        <span className={`badge ${
                          product.sizeTier === 'SMALL' ? 'tier-small' :
                          product.sizeTier === 'MEDIUM' ? 'tier-medium' : 'tier-large'
                        } text-micro`}>
                          {PRODUCT_SIZE_TIER_LABELS[product.sizeTier]}
                        </span>
                        {product.isFragile && (
                          <span className="badge badge-error text-micro">
                            Fragile (Yaoundé)
                          </span>
                        )}
                        {!product.isActive && (
                          <span className="badge badge-neutral text-micro">
                            Masqué
                          </span>
                        )}
                        {product.isWeddingGift && (
                          <span className="gift-badge text-micro">
                            <Gift className="h-3 w-3" aria-hidden="true" />
                            Idée Cadeau
                          </span>
                        )}
                        {product.isFeatured && (
                          <span className="featured-badge text-micro">
                            <Star className="h-3 w-3" aria-hidden="true" />
                            Vedette
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-ink-muted">
                        {product.categoryName ?? 'Catégorie'} ·{' '}
                        <span className="font-semibold text-ink">
                          {formatXAF(product.unitPriceXaf)}
                        </span>
                      </p>
                      <p className="line-clamp-1 text-xs text-ink-muted">
                        {product.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleActive(product)}
                        className="btn btn-secondary btn-sm gap-1"
                        title={product.isActive ? 'Masquer en vitrine' : 'Afficher en vitrine'}
                      >
                        {product.isActive ? (
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span className="hidden md:inline">
                          {product.isActive ? 'Masquer' : 'Activer'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openEditModal(product)}
                        className="btn btn-primary btn-sm gap-1 border-brand-night bg-brand-night/5 text-brand-night hover:bg-brand-night/10"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        Modifier
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDeleteProduct(product)}
                        aria-label={`Supprimer ${product.name}`}
                        className={`btn btn-sm ${
                          isBusy ? 'btn-secondary' : 'btn-ghost text-ink-muted hover:text-error hover:bg-error-bg'
                        }`}
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}