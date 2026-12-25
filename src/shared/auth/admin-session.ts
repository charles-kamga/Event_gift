/**
 * Jeton de session administrateur (compatible Edge / middleware et Node).
 *
 * Format v2 : `v2.<sessionId>.<expiresAtMs>.<randomSecret64Hex>.<hmacBase64Url>`
 * - Le middleware Edge verifie instantanement la signature HMAC-SHA256 et l'expiration.
 * - Cote serveur (RSC / Server Actions / API), `SHA-256(randomSecret)` est verifie
 *   contre la table `admin_sessions` (`revoked_at IS NULL`) pour permettre un vrai
 *   logout serveur et une revocation a distance en cas de perte du telephone.
 * - Duree de vie glissante : 90 jours (renouvelee automatiquement a l'usage).
 */

export const ADMIN_SESSION_COOKIE = 'electrolux_admin_session';

/** Duree de vie glissante de la session sur appareil de confiance : 90 jours. */
export const ADMIN_SESSION_TTL_SECONDS = 90 * 24 * 60 * 60;

/** Seuil minimal entre deux prolongations en base : 15 minutes. */
export const ADMIN_SESSION_TOUCH_INTERVAL_MS = 15 * 60 * 1000;

const TOKEN_PREFIX = 'v2';
const MAX_TOKEN_LENGTH = 512;
const CLOCK_SKEW_MS = 60_000;

const encoder = new TextEncoder();

function toHex(bytes: Uint8Array): string {
  let out = '';
  for (const byte of bytes) {
    out += byte.toString(16).padStart(2, '0');
  }
  return out;
}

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
 * Resout la cle de signature HMAC : `ADMIN_SESSION_SECRET` prioritaire,
 * sinon derivation SHA-256 de `ADMIN_PASSWORD`.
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
    encoder.encode(`electrolux-admin-session-v2:${password}`)
  );
  return toBase64Url(new Uint8Array(digest));
}

export function isAdminPasswordConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD?.trim());
}

export async function hashAdminSessionSecret(secret: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(secret));
  return toHex(new Uint8Array(digest));
}

export interface GeneratedAdminSessionCredentials {
  sessionId: string;
  randomSecret: string;
  tokenHash: string;
  expiresAtMs: number;
  expiresAtIso: string;
  cookieToken: string;
}

export async function generateAdminSessionCredentials(
  nowMs: number = Date.now()
): Promise<GeneratedAdminSessionCredentials> {
  const secret = await resolveAdminSessionSecret();
  if (!secret) {
    throw new Error('ADMIN_PASSWORD manquant : impossible de creer une session administrateur.');
  }

  const sessionId = crypto.randomUUID();
  const randomBytes = new Uint8Array(32);
  crypto.getRandomValues(randomBytes);
  const randomSecret = toHex(randomBytes);
  const tokenHash = await hashAdminSessionSecret(randomSecret);

  const expiresAtMs = Math.floor(nowMs) + ADMIN_SESSION_TTL_SECONDS * 1000;
  const payload = `${TOKEN_PREFIX}.${sessionId}.${expiresAtMs}.${randomSecret}`;

  const key = await importHmacKey(secret);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  const cookieToken = `${payload}.${toBase64Url(new Uint8Array(signature))}`;

  return {
    sessionId,
    randomSecret,
    tokenHash,
    expiresAtMs,
    expiresAtIso: new Date(expiresAtMs).toISOString(),
    cookieToken,
  };
}

export interface ParsedAdminSessionCookie {
  sessionId: string;
  expiresAtMs: number;
  randomSecret: string;
}

export async function parseAndVerifyAdminSessionCookie(
  token: string | undefined | null,
  nowMs: number = Date.now()
): Promise<ParsedAdminSessionCookie | null> {
  if (!token || token.length > MAX_TOKEN_LENGTH) {
    return null;
  }

  const parts = token.split('.');
  if (parts.length !== 5) {
    return null;
  }

  const [prefix, sessionId, expiresRaw, randomSecret, signatureRaw] = parts;
  if (prefix !== TOKEN_PREFIX || !sessionId || !expiresRaw || !randomSecret || !signatureRaw) {
    return null;
  }

  if (!/^[0-9a-f-]{36}$/i.test(sessionId) || !/^[0-9a-f]{64}$/i.test(randomSecret)) {
    return null;
  }

  const expiresAtMs = Number(expiresRaw);
  if (!Number.isSafeInteger(expiresAtMs) || expiresAtMs <= nowMs - CLOCK_SKEW_MS) {
    return null;
  }
  if (expiresAtMs <= nowMs) {
    return null;
  }

  const secret = await resolveAdminSessionSecret();
  if (!secret) {
    return null;
  }

  try {
    const key = await importHmacKey(secret);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      fromBase64Url(signatureRaw) as BufferSource,
      encoder.encode(`${prefix}.${sessionId}.${expiresRaw}.${randomSecret}`)
    );
    if (!valid) return null;
    return { sessionId, expiresAtMs, randomSecret };
  } catch {
    return null;
  }
}

export async function verifyAdminSessionToken(
  token: string | undefined | null,
  nowMs: number = Date.now()
): Promise<boolean> {
  const parsed = await parseAndVerifyAdminSessionCookie(token, nowMs);
  return parsed !== null;
}
