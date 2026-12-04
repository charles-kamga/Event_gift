import 'server-only';
import crypto from 'node:crypto';

/**
 * Genere un jeton de suivi haute entropie (32 octets = 256 bits -> 64 hex)
 * et son condensat SHA-256 (seul le hash est stocke en base : RG-08, ADR-0002).
 */
export function generateTrackingToken(): { token: string; tokenHash: string } {
  const token = crypto.randomBytes(32).toString('hex');
  return {
    token,
    tokenHash: hashTrackingToken(token),
  };
}

export function hashTrackingToken(token: string): string {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
}

/**
 * Verifie le format attendu d'un tracking_token (64 caracteres hexadecimaux).
 */
export function isValidTrackingTokenFormat(token: string): boolean {
  return /^[a-f0-9]{64}$/i.test(token);
}

/**
 * Calcule la signature HMAC-SHA256 hexadecimale d'un corps brut (Notch Pay).
 */
export function signHmacSha256(rawBody: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');
}

/**
 * Verification constante dans le temps (anti timing attack) de x-notch-signature.
 */
export function verifyHmacSha256(
  rawBody: string,
  signatureHeader: string | null | undefined,
  secret: string
): boolean {
  if (!signatureHeader || !secret) {
    return false;
  }

  const normalizedHeader = signatureHeader.trim().replace(/^sha256=/i, '');
  if (!/^[a-f0-9]{64}$/i.test(normalizedHeader)) {
    return false;
  }

  const expectedHex = signHmacSha256(rawBody, secret);
  const providedBuf = Buffer.from(normalizedHeader.toLowerCase(), 'hex');
  const expectedBuf = Buffer.from(expectedHex.toLowerCase(), 'hex');

  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

export function generateOrderNumber(sequence: number, date = new Date()): string {
  const year = date.getUTCFullYear();
  const padded = String(sequence).padStart(4, '0');
  return `CMD-${year}-${padded}`;
}

export function generateInvoiceNumber(sequence: number, date = new Date()): string {
  const year = date.getUTCFullYear();
  const padded = String(sequence).padStart(4, '0');
  return `FAC-${year}-${padded}`;
}
