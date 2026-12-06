'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2, Pencil, Plus, Tags, Trash2, X, XCircle } from 'lucide-react';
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
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function remove(category: CategoryDTO) {
    setConfirmDeleteId(null);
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
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-medium text-muted sm:text-sm">
          {categories.length} catégorie{categories.length > 1 ? 's' : ''} configurée
          {categories.length > 1 ? 's' : ''}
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
          className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-error'}`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span className="flex-1">{feedback.message}</span>
        </div>
      )}

      {categories.length === 0 ? (
        <div className="card flex flex-col items-center gap-2.5 p-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-warm text-night">
            <Tags className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="text-base font-bold text-ink">Aucune catégorie</p>
          <p className="max-w-sm text-xs text-muted">
            Créez des univers pour classer vos produits.
          </p>
        </div>
      ) : (
        <ul className="grid gap-3.5 sm:grid-cols-2">
          {categories.map((category) => {
            const busy = pendingId === category.id;
            const confirming = confirmDeleteId === category.id;

            return (
              <li key={category.id} className="card flex flex-col justify-between p-4 sm:p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-ink">{category.name}</h2>
                        {!category.isActive && (
                          <span className="badge badge-muted">Masquée</span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-muted">
                        /{category.slug} · Position {category.displayOrder}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-muted sm:text-sm">
                    {category.description || 'Aucune description renseignée.'}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-end gap-1.5 border-t border-line pt-3">
                  <button
                    type="button"
                    onClick={() => setEditing(category)}
                    className="btn btn-outline h-11 px-3.5 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Modifier
                  </button>

                  {confirming ? (
                    <div className="flex items-center gap-1 rounded-full border border-error/30 bg-error-soft px-2.5 py-1">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void remove(category)}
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
                      onClick={() => setConfirmDeleteId(category.id)}
                      className="btn btn-ghost h-11 w-11 px-0 text-muted hover:bg-error-soft hover:text-error"
                      aria-label={`Supprimer la catégorie ${category.name}`}
                    >
                      {busy ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing && (
        <CategoryFormModal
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
    </div>
  );
}

function CategoryFormModal({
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
  const [mounted, setMounted] = useState(false);
  const [name, setName] = useState(category?.name ?? '');
  const [description, setDescription] = useState(category?.description ?? '');
  const [displayOrder, setDisplayOrder] = useState(
    String(category?.displayOrder ?? nextOrder)
  );
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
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

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-modal-title"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Fermer"
        className="fixed inset-0 bg-night-deep/55 backdrop-blur-xs animate-[var(--animate-fade-in)]"
      />

      <form
        onSubmit={handleSubmit}
        className="relative z-10 flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-paper shadow-2xl animate-[var(--animate-slide-up-sheet)] sm:rounded-3xl"
      >
        <div className="flex items-center justify-between gap-3 bg-night-deep px-5 py-4 text-white">
          <h2 id="category-modal-title" className="truncate text-base font-bold text-white">
            {category ? `Modifier « ${category.name} »` : 'Nouvelle catégorie'}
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
              placeholder="Ex. Électroménager Cuisine"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="category-order" className="label">
                Position d&apos;affichage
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
              <button
                type="button"
                role="switch"
                aria-checked={isActive}
                onClick={() => setIsActive((prev) => !prev)}
                className="flex min-h-11 w-full items-center justify-between rounded-xl border border-line bg-surface px-3.5 text-xs font-semibold text-ink"
              >
                <span>Catégorie visible</span>
                <span
                  className={`relative inline-flex h-6 w-10 items-center rounded-full transition-colors ${
                    isActive ? 'bg-night' : 'bg-line-strong'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                      isActive ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </span>
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="category-description" className="label">
              Description courte
            </label>
            <textarea
              id="category-description"
              rows={3}
              maxLength={300}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="field resize-none"
              placeholder="Décrivez cet univers en une phrase."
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
            {category ? 'Enregistrer' : 'Créer la catégorie'}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
}
