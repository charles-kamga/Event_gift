/**
 * Jeton de session administrateur (compatible Edge / middleware et Node).
 *
 * Le back-office est protege par un mot de passe unique stocke dans `.env`
 * (`ADMIN_PASSWORD`). Ce module ne fait aucune I/O : il signe et verifie un
 * jeton opaque `v1.<emis>.<expire>.<signature>` (HMAC-SHA256).
 *
 * Points de securite :
 * - La cle HMAC derive de `ADMIN_SESSION_SECRET` s'il est fourni, sinon de
 *   `ADMIN_PASSWORD` : modifier le mot de passe invalide donc toutes les sessions.
 * - Aucune donnee sensitive dans le cookie (pas d'e-mail, pas de role).
 * - Verification a temps constant (crypto.subtle.verify).
 */

export const ADMIN_SESSION_COOKIE = 'eg_admin_session';

/** Duree de vie de la session : 12 heures. */
export const ADMIN_SESSION_TTL_SECONDS = 12 * 60 * 60;

const TOKEN_PREFIX = 'v1';
const MAX_TOKEN_LENGTH = 512;
const CLOCK_SKEW_MS = 60_000;

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(value: string): Uint8Array {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

/**
 * Resout la cle de signature : `ADMIN_SESSION_SECRET` sinon derivation SHA-256
 * de `ADMIN_PASSWORD`. Retourne null si aucun secret n'est configure.
 */
export async function resolveAdminSessionSecret(): Promise<string | null> {
  const explicitSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (explicitSecret) {
    return explicitSecret;
  }

  const password = process.env.ADMIN_PASSWORD?.trim();
  if (!password) {
    return null;
  }

  const digest = await crypto.subtle.digest(
    'SHA-256',
    encoder.encode(`event-gift-admin-session:${password}`)
  );
  return toBase64Url(new Uint8Array(digest));
}

export function isAdminPasswordConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD?.trim());
}

export async function createAdminSessionToken(nowMs: number = Date.now()): Promise<string> {
  const secret = await resolveAdminSessionSecret();
  if (!secret) {
    throw new Error('ADMIN_PASSWORD manquant : impossible de creer une session administrateur.');
  }

  const issuedAt = Math.floor(nowMs);
  const expiresAt = issuedAt + ADMIN_SESSION_TTL_SECONDS * 1000;
  const payload = `${TOKEN_PREFIX}.${issuedAt}.${expiresAt}`;

  const key = await importHmacKey(secret);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));

  return `${payload}.${toBase64Url(new Uint8Array(signature))}`;
}

export async function verifyAdminSessionToken(
  token: string | undefined | null,
  nowMs: number = Date.now()
): Promise<boolean> {
  if (!token || token.length > MAX_TOKEN_LENGTH) {
    return false;
  }

  const parts = token.split('.');
  if (parts.length !== 4) {
    return false;
  }

  const [prefix, issuedRaw, expiresRaw, signatureRaw] = parts;
  if (prefix !== TOKEN_PREFIX || !issuedRaw || !expiresRaw || !signatureRaw) {
    return false;
  }

  const issuedAt = Number(issuedRaw);
  const expiresAt = Number(expiresRaw);
  if (!Number.isSafeInteger(issuedAt) || !Number.isSafeInteger(expiresAt)) {
    return false;
  }
  if (expiresAt <= nowMs || issuedAt > nowMs + CLOCK_SKEW_MS || issuedAt >= expiresAt) {
    return false;
  }

  const secret = await resolveAdminSessionSecret();
  if (!secret) {
    return false;
  }

  try {
    const key = await importHmacKey(secret);
    return await crypto.subtle.verify(
      'HMAC',
      key,
      fromBase64Url(signatureRaw) as BufferSource,
      encoder.encode(`${prefix}.${issuedRaw}.${expiresRaw}`)
    );
  } catch {
    return false;
  }
}
