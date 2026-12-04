import 'server-only';

/**
 * Detection stricte de la configuration externe (Supabase & passerelle Mobile Money).
 * - Mode paiement par defaut : 'direct_deposit' (Depot prive OM/MoMo + Preuve de Recu).
 * - Mode 'sandbox' : simulation Notch Pay locale/CI (strictement bloque en production).
 * - Mode 'live' : Notch Pay production (exige NOTCHPAY_PUBLIC_KEY & NOTCHPAY_HASH_KEY).
 */

export type PaymentGatewayMode = 'direct_deposit' | 'sandbox' | 'live';

export function isTestRuntime(): boolean {
  return Boolean(process.env.VITEST || process.env.NODE_ENV === 'test');
}

export function isNextBuildPhase(): boolean {
  return process.env.NEXT_PHASE === 'phase-production-build';
}

export function isStrictProductionRuntime(): boolean {
  if (process.env.VERCEL_ENV === 'production') {
    return true;
  }
  if (isTestRuntime() || isNextBuildPhase()) {
    return false;
  }
  return process.env.NODE_ENV === 'production';
}

export function isSupabaseConfigured(): boolean {
  if (isTestRuntime() && process.env.VERCEL_ENV !== 'production') {
    return false;
  }
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  );
}

export function isSupabaseServiceConfigured(): boolean {
  if (isTestRuntime() && process.env.VERCEL_ENV !== 'production') {
    return false;
  }
  return Boolean(
    isSupabaseConfigured() && process.env.SUPABASE_SECRET_KEY?.trim()
  );
}

export function assertLocalFallbackAllowed(operation: string): void {
  if (isStrictProductionRuntime()) {
    throw new Error(
      `Configuration Supabase serveur requise en production pour "${operation}" (SUPABASE_SECRET_KEY / NEXT_PUBLIC_SUPABASE_URL).`
    );
  }
}

export function getAppBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (raw) {
    return raw.replace(/\/+$/, '');
  }
  return 'http://localhost:3000';
}

export function getPaymentGatewayMode(): PaymentGatewayMode {
  const mode = process.env.PAYMENT_GATEWAY_MODE?.trim().toLowerCase();

  if (mode === 'live') {
    const hasLiveKeys = Boolean(
      process.env.NOTCHPAY_PUBLIC_KEY?.trim() &&
        process.env.NOTCHPAY_HASH_KEY?.trim()
    );
    if (hasLiveKeys) {
      return 'live';
    }
    throw new Error(
      'Configuration Notch Pay invalide : PAYMENT_GATEWAY_MODE=live requiert NOTCHPAY_PUBLIC_KEY et NOTCHPAY_HASH_KEY.'
    );
  }

  if (mode === 'sandbox') {
    if (isStrictProductionRuntime()) {
      throw new Error(
        'Le mode Notch Pay Sandbox est strictement interdit en production.'
      );
    }
    return 'sandbox';
  }

  // Par defaut : Depot Prive Orange Money / MTN MoMo + Preuve de Recu (sans code marchand)
  return 'direct_deposit';
}

export function getNotchPayHashKey(): string {
  const key = process.env.NOTCHPAY_HASH_KEY?.trim();
  if (key) return key;

  if (isStrictProductionRuntime()) {
    throw new Error('NOTCHPAY_HASH_KEY manquant en production.');
  }

  if (getPaymentGatewayMode() === 'sandbox') {
    return 'sandbox-notchpay-dev-hash-key-local-only';
  }
  throw new Error('NOTCHPAY_HASH_KEY manquant.');
}
