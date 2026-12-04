'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  FolderKanban,
  Loader2,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
} from '@/modules/admin/admin.actions';
import type { CategoryDTO, ProductDTO } from '@/shared/types/commerce';

interface CategoriesManagerPanelProps {
  categories: CategoryDTO[];
  products: ProductDTO[];
  onCategoriesChange: (next: CategoryDTO[]) => void;
  onFeedback: (feedback: { type: 'success' | 'error'; text: string } | null) => void;
}

interface CategoryDraft {
  name: string;
  description: string;
  displayOrder: string;
  isActive: boolean;
}

export function CategoriesManagerPanel({
  categories,
  products,
  onCategoriesChange,
  onFeedback,
}: CategoriesManagerPanelProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(categories.length === 0);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [drafts, setDrafts] = useState<Record<string, CategoryDraft>>(() => {
    const map: Record<string, CategoryDraft> = {};
    for (const cat of categories) {
      map[cat.id] = {
        name: cat.name,
        description: cat.description,
        displayOrder: String(cat.displayOrder),
        isActive: cat.isActive,
      };
    }
    return map;
  });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function syncDraft(cat: CategoryDTO) {
    setDrafts((prev) => ({
      ...prev,
      [cat.id]: {
        name: cat.name,
        description: cat.description,
        displayOrder: String(cat.displayOrder),
        isActive: cat.isActive,
      },
    }));
  }

  function handleCreateCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onFeedback(null);
    if (newName.trim().length < 2) {
      onFeedback({
        type: 'error',
        text: 'Le nom de catégorie doit contenir au moins 2 caractères.',
      });
      return;
    }

    setBusyId('new');
    startTransition(async () => {
      try {
        const res = await createCategoryAction({
          name: newName.trim(),
          description: newDescription.trim(),
          isActive: true,
        });
        if (!res.ok) {
          onFeedback({ type: 'error', text: res.error });
          return;
        }
        const nextList = [...categories, res.data].sort(
          (a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name)
        );
        onCategoriesChange(nextList);
        syncDraft(res.data);
        setNewName('');
        setNewDescription('');
        onFeedback({ type: 'success', text: res.message });
        router.refresh();
      } finally {
        setBusyId(null);
      }
    });
  }

  function handleSaveCategory(cat: CategoryDTO) {
    const draft = drafts[cat.id];
    if (!draft) return;

    const orderNum = Number.parseInt(draft.displayOrder.trim(), 10);
    if (!Number.isSafeInteger(orderNum) || orderNum < 0) {
      onFeedback({
        type: 'error',
        text: "L'ordre d'affichage doit être un entier positif ou nul.",
      });
      return;
    }

    onFeedback(null);
    setBusyId(cat.id);
    startTransition(async () => {
      try {
        const res = await updateCategoryAction({
          id: cat.id,
          name: draft.name.trim(),
          description: draft.description.trim(),
          displayOrder: orderNum,
          isActive: draft.isActive,
        });
        if (!res.ok) {
          onFeedback({ type: 'error', text: res.error });
          return;
        }
        const nextList = categories
          .map((item) => (item.id === res.data.id ? res.data : item))
          .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
        onCategoriesChange(nextList);
        syncDraft(res.data);
        onFeedback({ type: 'success', text: res.message });
        router.refresh();
      } finally {
        setBusyId(null);
      }
    });
  }

  function handleToggleCategoryActive(cat: CategoryDTO) {
    onFeedback(null);
    setBusyId(cat.id);
    startTransition(async () => {
      try {
        const res = await updateCategoryAction({
          id: cat.id,
          isActive: !cat.isActive,
        });
        if (!res.ok) {
          onFeedback({ type: 'error', text: res.error });
          return;
        }
        const nextList = categories.map((item) =>
          item.id === res.data.id ? res.data : item
        );
        onCategoriesChange(nextList);
        syncDraft(res.data);
        onFeedback({
          type: 'success',
          text: res.data.isActive
            ? `Catégorie « ${res.data.name} » visible en vitrine.`
            : `Catégorie « ${res.data.name} » masquée de la vitrine.`,
        });
        router.refresh();
      } finally {
        setBusyId(null);
      }
    });
  }

  function handleDeleteCategory(cat: CategoryDTO) {
    const linkedCount = products.filter((p) => p.categoryId === cat.id).length;
    if (linkedCount > 0) {
      onFeedback({
        type: 'error',
        text: `Impossible de supprimer « ${cat.name} » : ${linkedCount} produit(s) y sont encore rattachés. Déplacez ou supprimez ces produits d'abord.`,
      });
      return;
    }

    const confirmed = window.confirm(
      `Supprimer définitivement la catégorie « ${cat.name} » ?`
    );
    if (!confirmed) return;

    onFeedback(null);
    setBusyId(cat.id);
    startTransition(async () => {
      try {
        const res = await deleteCategoryAction({ id: cat.id });
        if (!res.ok) {
          onFeedback({ type: 'error', text: res.error });
          return;
        }
        onCategoriesChange(categories.filter((item) => item.id !== cat.id));
        onFeedback({ type: 'success', text: res.message });
        router.refresh();
      } finally {
        setBusyId(null);
      }
    });
  }

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#01255F]/10 text-[#01255F]">
            <FolderKanban className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-zinc-900">
              Catégories du catalogue ({categories.length})
            </h3>
            <p className="text-xs text-zinc-500">
              Créez, renommez ou organisez vos propres rayons avant d’ajouter vos articles.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-[#FAF8F5] px-3 py-1.5 text-xs font-semibold text-[#01255F] transition hover:border-[#01255F]/40"
        >
          {isOpen ? (
            <>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Masquer les catégories
            </>
          ) : (
            <>
              <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
              Gérer les catégories
            </>
          )}
        </button>
      </div>

      {isOpen && (
        <div className="space-y-4 border-t border-zinc-100 p-4">
          <form
            onSubmit={handleCreateCategory}
            className="grid gap-3 rounded-xl border border-[#01255F]/15 bg-[#FAF8F5] p-3.5 sm:grid-cols-12 sm:items-end"
          >
            <div className="space-y-1 sm:col-span-4">
              <label
                htmlFor="new-category-name"
                className="block text-xs font-semibold text-zinc-700"
              >
                Nouvelle catégorie *
              </label>
              <input
                id="new-category-name"
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ex. Arts de la Table & Vaisselle"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm text-zinc-900 focus:border-[#01255F] focus:outline-none focus:ring-2 focus:ring-[#01255F]/20"
              />
            </div>

            <div className="space-y-1 sm:col-span-5">
              <label
                htmlFor="new-category-desc"
                className="block text-xs font-semibold text-zinc-700"
              >
                Description courte (optionnelle)
              </label>
              <input
                id="new-category-desc"
                type="text"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Coffrets verres, services de table et plateaux cadeaux"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm text-zinc-900 focus:border-[#01255F] focus:outline-none focus:ring-2 focus:ring-[#01255F]/20"
              />
            </div>

            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={isPending && busyId === 'new'}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#01255F] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#011b47] disabled:opacity-60"
              >
                {isPending && busyId === 'new' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Ajouter la catégorie
              </button>
            </div>
          </form>

          {categories.length === 0 ? (
            <p className="py-3 text-center text-xs text-zinc-500">
              Aucune catégorie définie. Créez votre première catégorie ci-dessus.
            </p>
          ) : (
            <div className="space-y-2.5">
              {categories.map((cat) => {
                const draft = drafts[cat.id] ?? {
                  name: cat.name,
                  description: cat.description,
                  displayOrder: String(cat.displayOrder),
                  isActive: cat.isActive,
                };
                const linkedCount = products.filter((p) => p.categoryId === cat.id).length;
                const isBusy = isPending && busyId === cat.id;

                return (
                  <div
                    key={cat.id}
                    className={`grid gap-2.5 rounded-xl border p-3 sm:grid-cols-12 sm:items-center ${
                      cat.isActive
                        ? 'border-zinc-200 bg-white'
                        : 'border-zinc-200 bg-zinc-50 opacity-80'
                    }`}
                  >
                    <div className="space-y-1 sm:col-span-4">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          aria-label={`Nom de la catégorie ${cat.name}`}
                          value={draft.name}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [cat.id]: { ...draft, name: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-zinc-300 px-2.5 py-1 text-sm font-medium text-zinc-900"
                        />
                      </div>
                      <p className="text-[11px] text-zinc-500">
                        {linkedCount} produit(s) ·{' '}
                        {cat.isActive ? (
                          <span className="inline-flex items-center gap-0.5 text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Visible
                          </span>
                        ) : (
                          'Masquée'
                        )}
                      </p>
                    </div>

                    <div className="sm:col-span-4">
                      <input
                        type="text"
                        aria-label={`Description de ${cat.name}`}
                        value={draft.description}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [cat.id]: { ...draft, description: e.target.value },
                          }))
                        }
                        placeholder="Description"
                        className="w-full rounded-lg border border-zinc-300 px-2.5 py-1 text-xs text-zinc-700"
                      />
                    </div>

                    <div className="sm:col-span-1">
                      <input
                        type="number"
                        min={0}
                        aria-label={`Ordre de ${cat.name}`}
                        value={draft.displayOrder}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [cat.id]: { ...draft, displayOrder: e.target.value },
                          }))
                        }
                        title="Ordre d'affichage"
                        className="w-full rounded-lg border border-zinc-300 px-2 py-1 text-center text-xs text-zinc-800"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-1.5 sm:col-span-3">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleCategoryActive(cat)}
                        title={cat.isActive ? 'Masquer en vitrine' : 'Afficher en vitrine'}
                        className="rounded-lg border border-zinc-200 bg-white p-1.5 text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
                      >
                        {cat.isActive ? (
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSaveCategory(cat)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#01255F] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#011b47] disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        Sauver
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDeleteCategory(cat)}
                        aria-label={`Supprimer la catégorie ${cat.name}`}
                        className="rounded-lg border border-zinc-200 bg-white p-1.5 text-zinc-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
