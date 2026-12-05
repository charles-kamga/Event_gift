/**
 * Compression navigateur d'une image vers WebP sous un seuil strict de poids.
 * Utilisée par la console d'administration pour préparer les visuels produits.
 */

const MAX_DIMENSION = 1600;
const QUALITY_STEPS = [0.9, 0.82, 0.74, 0.66, 0.58, 0.5, 0.42, 0.34];

export interface CompressedWebp {
  blob: Blob;
  width: number;
  height: number;
}

async function loadBitmap(file: File): Promise<ImageBitmap> {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(file);
  }

  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('Image illisible.'));
      element.src = url;
    });
    return await createImageBitmap(image);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function canvasToWebp(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Conversion WebP impossible.'));
          return;
        }
        resolve(blob);
      },
      'image/webp',
      quality
    );
  });
}

export async function compressImageToWebp(
  file: File,
  maxBytes: number
): Promise<CompressedWebp> {
  const bitmap = await loadBitmap(file);

  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Contexte graphique indisponible dans ce navigateur.');
  }
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  let smallest: Blob | null = null;

  for (const quality of QUALITY_STEPS) {
    const blob = await canvasToWebp(canvas, quality);
    if (!smallest || blob.size < smallest.size) {
      smallest = blob;
    }
    if (blob.size <= maxBytes) {
      return { blob, width, height };
    }
  }

  // Dernier recours : réduire la résolution puis re-tenter au seuil le plus bas.
  if (smallest && smallest.size > maxBytes) {
    const ratio = Math.sqrt(maxBytes / smallest.size) * 0.92;
    const nextWidth = Math.max(1, Math.round(width * ratio));
    const nextHeight = Math.max(1, Math.round(height * ratio));
    const smallCanvas = document.createElement('canvas');
    smallCanvas.width = nextWidth;
    smallCanvas.height = nextHeight;
    const smallContext = smallCanvas.getContext('2d');
    if (smallContext) {
      smallContext.drawImage(canvas, 0, 0, nextWidth, nextHeight);
      for (const quality of QUALITY_STEPS) {
        const blob = await canvasToWebp(smallCanvas, quality);
        if (blob.size <= maxBytes) {
          return { blob, width: nextWidth, height: nextHeight };
        }
      }
    }
  }

  throw new Error(
    `Impossible de compresser l'image sous ${Math.floor(maxBytes / 1024)} Ko. Essayez une photo plus légère.`
  );
}
