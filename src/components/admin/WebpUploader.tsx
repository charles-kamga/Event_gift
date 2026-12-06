'use client';

import { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2, UploadCloud } from 'lucide-react';
import { uploadProductImageAction } from '@/modules/admin/admin.actions';
import { MAX_PRODUCT_WEBP_BYTES } from '@/shared/security/webp';
import { compressImageToWebp } from './webp-compress';

interface WebpUploaderProps {
  value: string | null;
  onChange: (imagePath: string | null) => void;
  folder?: 'products' | 'branding';
  label?: string;
}

export function WebpUploader({
  value,
  onChange,
  folder = 'products',
  label = 'Visuel du produit',
}: WebpUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File | null) {
    if (!file) return;
    setError(null);
    setIsProcessing(true);

    try {
      const compressed = await compressImageToWebp(file, MAX_PRODUCT_WEBP_BYTES);
      const webpFile = new File([compressed.blob], 'visuel.webp', {
        type: 'image/webp',
      });

      const formData = new FormData();
      formData.append('file', webpFile);
      formData.append('folder', folder);
      formData.append('filenameHint', file.name.replace(/\.[^.]+$/, '') || 'visuel');

      const result = await uploadProductImageAction(formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }

      onChange(result.data.imagePath);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Impossible de traiter cette image.'
      );
    } finally {
      setIsProcessing(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  }

  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex flex-wrap items-center gap-3.5 rounded-2xl border border-line bg-surface p-3.5">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isProcessing}
          className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-line-strong bg-paper transition-opacity hover:opacity-90"
          aria-label="Sélectionner une image"
        >
          {value ? (
            <img
              src={value}
              alt="Aperçu visuel"
              className={
                folder === 'branding'
                  ? 'h-full w-full object-contain p-1.5'
                  : 'h-full w-full object-cover'
              }
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-night/30">
              <ImagePlus className="h-6 w-6" aria-hidden="true" />
            </div>
          )}
        </button>

        <div className="flex min-w-[180px] flex-1 flex-col gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => void handleFile(event.target.files?.[0] ?? null)}
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={isProcessing}
              className="btn btn-outline btn-md"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Compression…
                </>
              ) : (
                <>
                  <UploadCloud className="h-4 w-4" aria-hidden="true" />
                  {value ? 'Remplacer' : 'Choisir une image'}
                </>
              )}
            </button>

            {value && (
              <button
                type="button"
                onClick={() => onChange(null)}
                className="btn btn-ghost btn-md text-error hover:bg-error-soft"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Retirer
              </button>
            )}
          </div>

          <p className="text-[11px] leading-relaxed text-muted">
            Converti automatiquement en WebP léger (≤ 200 Ko). Formats JPG, PNG et WebP.
          </p>

          {error && (
            <p role="alert" className="text-xs font-semibold text-error">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
