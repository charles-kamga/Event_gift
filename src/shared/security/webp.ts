export const MAX_PRODUCT_WEBP_BYTES = 200 * 1024; // 200 Ko
export const MAX_RECEIPT_WEBP_BYTES = 150 * 1024; // 150 Ko
export const DATA_WEBP_PREFIX = 'data:image/webp;base64,';

export function hasValidWebpMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 12) return false;
  // RIFF (0..3) .... WEBP (8..11)
  return (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  );
}

export function estimateBase64Bytes(base64Payload: string): number {
  const cleaned = base64Payload.replace(/\s+/g, '');
  if (!cleaned || !/^[A-Za-z0-9+/]+={0,2}$/.test(cleaned)) {
    return -1;
  }
  const padding = cleaned.endsWith('==') ? 2 : cleaned.endsWith('=') ? 1 : 0;
  return Math.floor((cleaned.length * 3) / 4) - padding;
}

/**
 * Decode et valide une data-URL WebP (magic bytes RIFF....WEBP et taille max stricte).
 */
export function decodeAndValidateWebpDataUrl(
  dataUrl: string,
  maxBytes: number
): Uint8Array {
  const trimmed = dataUrl.trim();
  if (!trimmed.startsWith(DATA_WEBP_PREFIX)) {
    throw new Error('Format de capture invalide : image WebP requise.');
  }
  const base64Part = trimmed.slice(DATA_WEBP_PREFIX.length);
  const estimated = estimateBase64Bytes(base64Part);
  if (estimated <= 0 || estimated > maxBytes) {
    throw new Error(
      `Image WebP trop lourde ou corrompue (limite stricte : ${Math.floor(maxBytes / 1024)} Ko).`
    );
  }
  const bytes = Uint8Array.from(Buffer.from(base64Part, 'base64'));
  if (bytes.byteLength === 0 || bytes.byteLength > maxBytes) {
    throw new Error(
      `Taille image non conforme (${Math.ceil(bytes.byteLength / 1024)} Ko, max ${Math.floor(maxBytes / 1024)} Ko).`
    );
  }
  if (!hasValidWebpMagicBytes(bytes)) {
    throw new Error('Signature binaire WebP invalide (fichier non WebP rejeté).');
  }
  return bytes;
}
