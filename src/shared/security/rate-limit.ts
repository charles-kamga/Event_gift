import 'server-only';
import { isTestRuntime } from '@/shared/supabase/config';

interface Bucket {
  timestamps: number[];
}

declare global {
  // eslint-disable-next-line no-var
  var __electroluxRateLimitBuckets: Map<string, Bucket> | undefined;
}

function getBuckets(): Map<string, Bucket> {
  if (!globalThis.__electroluxRateLimitBuckets) {
    globalThis.__electroluxRateLimitBuckets = new Map();
  }
  return globalThis.__electroluxRateLimitBuckets;
}

export function extractClientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  return realIp || 'local-client';
}

/**
 * Limiteur de debit par fenetre glissante pour proteger les endpoints publics
 * contre l'epuisement de stock automatise (RG-05 / DoS).
 */
export function checkRateLimit(params: {
  namespace: string;
  key: string;
  maxRequests: number;
  windowMs: number;
  bypassInTest?: boolean;
}): { allowed: boolean; retryAfterSeconds: number } {
  if ((params.bypassInTest ?? true) && isTestRuntime()) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  const now = Date.now();
  const cutoff = now - params.windowMs;
  const fullKey = `${params.namespace}:${params.key}`;
  const buckets = getBuckets();

  const existing = buckets.get(fullKey) ?? { timestamps: [] };
  existing.timestamps = existing.timestamps.filter((ts) => ts > cutoff);

  if (existing.timestamps.length >= params.maxRequests) {
    const oldest = existing.timestamps[0] ?? now;
    const retryAfterMs = Math.max(1000, oldest + params.windowMs - now);
    buckets.set(fullKey, existing);
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  existing.timestamps.push(now);
  buckets.set(fullKey, existing);
  return { allowed: true, retryAfterSeconds: 0 };
}
