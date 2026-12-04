import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { invalidateCatalogCache } from '@/shared/cache/tags';
import { commerceRepo } from '@/shared/data/repository';

export const runtime = 'nodejs';

function isAuthorizedCronRequest(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) return false;
  const authHeader = request.headers.get('authorization')?.trim() ?? '';
  const expected = `Bearer ${cronSecret}`;
  const a = Buffer.from(authHeader, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Sonde de sante quotidienne (vercel.json : 0 8 * * *).
 * - Public : renvoie uniquement le statut minimal sans divulgation technique interne.
 * - Cron autorise (Authorization: Bearer CRON_SECRET) : renvoie les diagnostics
 *   et expire automatiquement les commandes PENDING_PAYMENT abandonnees (> 30 min)
 *   pour liberer le stock (RG-05).
 */
export async function GET(request: Request) {
  const isCron = isAuthorizedCronRequest(request);
  const health = await commerceRepo.checkDatabaseHealth();
  const timestamp = new Date().toISOString();

  if (!health.ok) {
    return NextResponse.json(
      isCron
        ? { status: 'degraded', backend: health.backend, latencyMs: health.latencyMs, timestamp }
        : { status: 'degraded', timestamp },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  let expiredPendingOrders: number | undefined;
  if (isCron) {
    try {
      expiredPendingOrders = await commerceRepo.expireStalePendingOrders(30);
      if (expiredPendingOrders > 0) {
        invalidateCatalogCache();
      }
    } catch {
      expiredPendingOrders = 0;
    }
  }

  return NextResponse.json(
    isCron
      ? {
          status: 'ok',
          backend: health.backend,
          latencyMs: health.latencyMs,
          expiredPendingOrders,
          timestamp,
        }
      : {
          status: 'ok',
          timestamp,
        },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
