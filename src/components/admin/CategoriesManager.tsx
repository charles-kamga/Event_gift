'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Pencil, Plus, Tags, Trash2, X } from 'lucide-react';
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
} from '@/modules/admin/admin.actions';
import type { CategoryDTO } from '@/shared/types/commerce';

interface CategoriesManagerProps {
  categories: CategoryDTO[];
}

interface Feedback {
  type: 'success' | 'error';
  message: string;
}

export function CategoriesManager({ categories }: CategoriesManagerProps) {
  const router = useRouter();
  const [editing, setEditing] = useState<CategoryDTO | 'new' | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function remove(category: CategoryDTO) {
    if (
      !window.confirm(
        `Supprimer la catégorie « ${category.name} » ? Les produits liés doivent d'abord être déplacés.`
      )
    ) {
      return;
    }
    setPendingId(category.id);
    setFeedback(null);
    const result = await deleteCategoryAction({ id: category.id });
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
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {categories.length} catégorie{categories.length > 1 ? 's' : ''} au catalogue
        </p>
        <button
          type="button"
          onClick={() => setEditing('new')}
          className="btn btn-primary btn-md"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nouvelle catégorie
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
        <CategoryForm
          category={editing === 'new' ? null : editing}
          nextOrder={categories.length + 1}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setFeedback({ type: 'success', message });
            setEditing(null);
            router.refresh();
          }}
        />
      )}

      {categories.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-night/5 text-night">
            <Tags className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="font-serif text-xl font-semibold text-ink">Aucune catégorie</p>
          <p className="max-w-sm text-sm text-muted">
            Créez des univers pour organiser votre catalogue.
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {categories.map((category) => (
            <li key={category.id} className="card flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-serif text-lg font-semibold text-ink">
                      {category.name}
                    </h3>
                    {!category.isActive && (
                      <span className="badge bg-zinc-100 text-zinc-600">Inactif</span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    /{category.slug} · ordre {category.displayOrder}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setEditing(category)}
                    className="btn btn-ghost btn-sm"
                    title="Modifier"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void remove(category)}
                    disabled={pendingId === category.id}
                    className="btn btn-ghost btn-sm text-rose-600 hover:bg-rose-50"
                    title="Supprimer"
                  >
                    {pendingId === category.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
              <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted">
                {category.description || 'Aucune description.'}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CategoryForm({
  category,
  nextOrder,
  onClose,
  onSaved,
}: {
  category: CategoryDTO | null;
  nextOrder: number;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [name, setName] = useState(category?.name ?? '');
  const [description, setDescription] = useState(category?.description ?? '');
  const [displayOrder, setDisplayOrder] = useState(
    String(category?.displayOrder ?? nextOrder)
  );
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const order = Number.parseInt(displayOrder, 10);
    if (!Number.isInteger(order) || order < 0) {
      setError("L'ordre d'affichage doit être un entier positif.");
      return;
    }

    setIsSaving(true);
    const payload = {
      name: name.trim(),
      description: description.trim(),
      displayOrder: order,
      isActive,
    };

    const result = category
      ? await updateCategoryAction({ ...payload, id: category.id })
      : await createCategoryAction(payload);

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
          {category ? `Modifier « ${category.name} »` : 'Nouvelle catégorie'}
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

      <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
        <div className="sm:col-span-2">
          <label htmlFor="category-name" className="label">
            Nom de la catégorie
          </label>
          <input
            id="category-name"
            type="text"
            required
            minLength={2}
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="field"
            placeholder="Ex. Électroménager"
          />
        </div>

        <div>
          <label htmlFor="category-order" className="label">
            Ordre d&apos;affichage
          </label>
          <input
            id="category-order"
            type="number"
            min={0}
            step={1}
            value={displayOrder}
            onChange={(event) => setDisplayOrder(event.target.value)}
            className="field tabular-nums"
          />
        </div>

        <div className="flex items-end">
          <label className="inline-flex cursor-pointer items-center gap-2 pb-3 text-sm font-medium text-ink">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="h-4 w-4 rounded border-line text-night focus:ring-night"
            />
            Catégorie active
          </label>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="category-description" className="label">
            Description
          </label>
          <textarea
            id="category-description"
            rows={3}
            maxLength={300}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="field resize-none"
            placeholder="Présentez cet univers en une phrase."
          />
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800 sm:col-span-2"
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
          {category ? 'Enregistrer' : 'Créer la catégorie'}
        </button>
      </div>
    </form>
  );
}
