'use client';

import { useId, useRef, useState } from 'react';
import { CheckCircle2, ImagePlus, Loader2, Trash2, AlertCircle } from 'lucide-react';
import { uploadProductImageAction } from '@/modules/admin/admin.actions';
import { MAX_WEBP_IMAGE_BYTES } from '@/modules/admin/admin-schemas';

const MAX_DIMENSION_PX = 1200;
const QUALITY_STEPS = [0.86, 0.78, 0.7, 0.62, 0.54, 0.45, 0.36, 0.28] as const;

interface ImageWebpUploaderProps {
  value: string | null;
  onChange: (nextPath: string | null) => void;
  folder?: 'products' | 'branding';
  filenameHint?: string;
  label?: string;
  hint?: string;
  disabled?: boolean;
}

interface CompressionStats {
  originalKb: number;
  finalKb: number;
  width: number;
  height: number;
  storage: 'supabase' | 'local-data-url';
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Impossible de décoder l'image sélectionnée."));
    };
    img.src = objectUrl;
  });
}

function canvasToWebpBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Échec de la conversion WebP dans le navigateur.'));
          return;
        }
        resolve(blob);
      },
      'image/webp',
      quality
    );
  });
}

async function compressFileToWebpUnder200Kb(file: File): Promise<{
  blob: Blob;
  width: number;
  height: number;
}> {
  const img = await loadImageElement(file);
  const naturalWidth = img.naturalWidth || img.width;
  const naturalHeight = img.naturalHeight || img.height;

  if (naturalWidth <= 0 || naturalHeight <= 0) {
    throw new Error("Dimensions d'image invalides.");
  }

  const initialScale = Math.min(1, MAX_DIMENSION_PX / Math.max(naturalWidth, naturalHeight));
  let targetWidth = Math.max(1, Math.round(naturalWidth * initialScale));
  let targetHeight = Math.max(1, Math.round(naturalHeight * initialScale));

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexte Canvas 2D indisponible dans ce navigateur.');
  }

  for (let resizePass = 0; resizePass < 4; resizePass += 1) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    ctx.clearRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    for (const quality of QUALITY_STEPS) {
      const blob = await canvasToWebpBlob(canvas, quality);
      if (blob.type === 'image/webp' && blob.size <= MAX_WEBP_IMAGE_BYTES) {
        return { blob, width: targetWidth, height: targetHeight };
      }
    }

    targetWidth = Math.max(240, Math.round(targetWidth * 0.78));
    targetHeight = Math.max(240, Math.round(targetHeight * 0.78));
  }

  throw new Error(
    "Impossible de compresser l'image sous 200 Ko en WebP. Essayez une image moins complexe."
  );
}

export function ImageWebpUploader({
  value,
  onChange,
  folder = 'products',
  filenameHint = 'image',
  label = 'Visuel WebP (≤ 200 Ko)',
  hint = 'Redimensionné automatiquement (max 1200 px) et compressé en WebP ≤ 200 Ko.',
  disabled = false,
}: ImageWebpUploaderProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<CompressionStats | null>(null);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Veuillez sélectionner un fichier image valide (JPG, PNG ou WebP).');
      return;
    }

    setError(null);
    setStats(null);
    setIsProcessing(true);

    try {
      const { blob, width, height } = await compressFileToWebpUnder200Kb(file);

      const safeBaseName =
        file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '-') || filenameHint;
      const webpFile = new File([blob], `${safeBaseName}.webp`, { type: 'image/webp' });

      const formData = new FormData();
      formData.append('file', webpFile);
      formData.append('folder', folder);
      formData.append('filenameHint', filenameHint || safeBaseName);

      const result = await uploadProductImageAction(formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }

      onChange(result.data.imagePath);
      setStats({
        originalKb: Number((file.size / 1024).toFixed(1)),
        finalKb: Number((result.data.sizeBytes / 1024).toFixed(1)),
        width,
        height,
        storage: result.data.storage,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erreur lors de la compression de l'image."
      );
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  function handleClear() {
    setError(null);
    setStats(null);
    onChange(null);
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-sm font-medium text-zinc-800">
          {label}
        </label>
        <span className="rounded-full bg-[#01255F]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#01255F]">
          WebP ≤ 200 Ko
        </span>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-[#FAF8F5] p-3 sm:flex-row sm:items-center">
        <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-zinc-200 bg-white">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value}
              alt="Aperçu compressé"
              className="h-full w-full object-cover"
            />
          ) : (
            <ImagePlus className="h-7 w-7 text-zinc-400" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-xs text-zinc-600">{hint}</p>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              id={inputId}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleFileChange}
              disabled={disabled || isProcessing}
              className="sr-only"
            />
            <label
              htmlFor={inputId}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#01255F] bg-[#01255F] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#011b47] ${
                disabled || isProcessing ? 'pointer-events-none opacity-60' : ''
              }`}
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Compression WebP…
                </>
              ) : (
                <>
                  <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                  {value ? "Changer l'image" : 'Choisir une image'}
                </>
              )}
            </label>

            {value && (
              <button
                type="button"
                onClick={handleClear}
                disabled={disabled || isProcessing}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-rose-300 hover:text-rose-700 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Retirer
              </button>
            )}
          </div>

          {stats && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-[#0f4c3a]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Compressé : {stats.originalKb} Ko →{' '}
                <strong>{stats.finalKb} Ko</strong> ({stats.width}×{stats.height}px ·{' '}
                {stats.storage === 'supabase' ? 'Supabase Storage' : 'WebP local'})
              </span>
            </p>
          )}

          {error && (
            <p
              role="alert"
              className="flex items-center gap-1.5 text-xs font-medium text-rose-700"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
