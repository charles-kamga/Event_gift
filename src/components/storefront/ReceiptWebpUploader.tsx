'use client';

import { useId, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileImage, Loader2, Trash2 } from 'lucide-react';
import { MAX_RECEIPT_WEBP_BYTES } from '@/shared/security/webp';

const MAX_DIMENSION_PX = 1280;
const QUALITY_STEPS = [0.85, 0.76, 0.66, 0.56, 0.46, 0.36, 0.26] as const;

interface ReceiptWebpUploaderProps {
  value: string | null;
  onChange: (dataUrl: string | null) => void;
  disabled?: boolean;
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
      reject(new Error("Impossible de lire l'image sélectionnée."));
    };
    img.src = objectUrl;
  });
}

function canvasToWebpBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Échec de la compression WebP dans votre navigateur.'));
          return;
        }
        resolve(blob);
      },
      'image/webp',
      quality
    );
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Conversion base64 impossible.'));
      }
    };
    reader.onerror = () => reject(new Error('Lecture du fichier compressé impossible.'));
    reader.readAsDataURL(blob);
  });
}

async function compressReceiptToWebpUnder150Kb(file: File): Promise<{
  dataUrl: string;
  sizeBytes: number;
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
    throw new Error('Canvas 2D indisponible dans ce navigateur.');
  }

  for (let resizePass = 0; resizePass < 5; resizePass += 1) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    ctx.clearRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    for (const quality of QUALITY_STEPS) {
      const blob = await canvasToWebpBlob(canvas, quality);
      if (blob.type === 'image/webp' && blob.size <= MAX_RECEIPT_WEBP_BYTES) {
        const dataUrl = await blobToDataUrl(blob);
        return { dataUrl, sizeBytes: blob.size };
      }
    }

    targetWidth = Math.max(240, Math.round(targetWidth * 0.76));
    targetHeight = Math.max(240, Math.round(targetHeight * 0.76));
  }

  throw new Error(
    "Impossible de compresser la capture sous 150 Ko en WebP. Essayez une capture d'écran recadrée."
  );
}

export function ReceiptWebpUploader({
  value,
  onChange,
  disabled = false,
}: ReceiptWebpUploaderProps) {
  const inputId = useId();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [finalKb, setFinalKb] = useState<number | null>(null);

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Veuillez choisir une image (capture d’écran PNG, JPG ou WebP).');
      return;
    }

    setError(null);
    setCompressing(true);

    try {
      const { dataUrl, sizeBytes } = await compressReceiptToWebpUnder150Kb(file);
      onChange(dataUrl);
      setFinalKb(Number((sizeBytes / 1024).toFixed(1)));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erreur lors de la compression du reçu.'
      );
    } finally {
      setCompressing(false);
      if (fileRef.current) {
        fileRef.current.value = '';
      }
    }
  }

  function handleRemove() {
    setError(null);
    setFinalKb(null);
    onChange(null);
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-xs font-semibold text-zinc-800">
          Capture du reçu Mobile Money (compressée auto en WebP ≤ 150 Ko)
        </label>
        <span className="rounded-full bg-[#01255F]/10 px-2 py-0.5 text-[10px] font-semibold text-[#01255F]">
          WebP ≤ 150 Ko
        </span>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-[#FAF8F5] p-3 sm:flex-row sm:items-center">
        {value ? (
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="Aperçu du reçu" className="h-full w-full object-cover" />
          </div>
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-zinc-300 bg-white text-zinc-400">
            <FileImage className="h-6 w-6" aria-hidden="true" />
          </div>
        )}

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              id={inputId}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleFileSelect}
              disabled={disabled || compressing}
              className="sr-only"
            />
            <label
              htmlFor={inputId}
              className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#01255F] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#011b47] ${
                disabled || compressing ? 'pointer-events-none opacity-60' : ''
              }`}
            >
              {compressing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Compression WebP…
                </>
              ) : (
                <>
                  <FileImage className="h-3.5 w-3.5" aria-hidden="true" />
                  {value ? 'Remplacer la capture' : 'Joindre la capture du reçu'}
                </>
              )}
            </label>

            {value && (
              <button
                type="button"
                onClick={handleRemove}
                disabled={disabled || compressing}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:border-rose-300 hover:text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Retirer
              </button>
            )}
          </div>

          {value && finalKb !== null && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Capture prête ({finalKb} Ko en WebP).
            </p>
          )}

          {error && (
            <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-rose-700">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
