import { MoneyXAF } from '@/shared/domain/money-xaf';

export const PRODUCT_SIZE_TIERS = ['SMALL', 'MEDIUM', 'LARGE'] as const;
export type ProductSizeTier = (typeof PRODUCT_SIZE_TIERS)[number];

export const PACKAGING_QUALITIES = ['NONE', 'STANDARD', 'PREMIUM'] as const;
export type PackagingQuality = (typeof PACKAGING_QUALITIES)[number];

export const PRODUCT_SIZE_TIER_LABELS: Record<ProductSizeTier, string> = {
  SMALL: 'Petit format',
  MEDIUM: 'Format moyen',
  LARGE: 'Grand format',
};

export const PACKAGING_QUALITY_LABELS: Record<PackagingQuality, string> = {
  NONE: 'Aucun',
  STANDARD: 'Standard',
  PREMIUM: 'Premium',
};

export interface PackagingMatrixOption {
  code: string;
  priceSmallXaf: number;
  priceMediumXaf: number;
  priceLargeXaf: number;
}

export function normalizePackagingQuality(code: string): PackagingQuality {
  const upper = code.trim().toUpperCase();
  if (upper === 'PREMIUM' || upper === 'WEDDING_PRESTIGE') return 'PREMIUM';
  if (upper === 'STANDARD') return 'STANDARD';
  return 'NONE';
}

export function getPackagingUnitPriceForTier(
  option: PackagingMatrixOption,
  sizeTier: ProductSizeTier
): number {
  const quality = normalizePackagingQuality(option.code);
  if (quality === 'NONE') return 0;

  switch (sizeTier) {
    case 'SMALL':
      return MoneyXAF.of(option.priceSmallXaf).toNumber();
    case 'MEDIUM':
      return MoneyXAF.of(option.priceMediumXaf).toNumber();
    case 'LARGE':
      return MoneyXAF.of(option.priceLargeXaf).toNumber();
  }
}

export function computeOrderPackagingFeeXaf(
  option: PackagingMatrixOption | null | undefined,
  items: ReadonlyArray<{ sizeTier: ProductSizeTier; quantity: number }>
): { totalPackagingFeeXaf: number; lineFeesXaf: number[] } {
  if (!option || normalizePackagingQuality(option.code) === 'NONE') {
    return {
      totalPackagingFeeXaf: 0,
      lineFeesXaf: items.map(() => 0),
    };
  }

  let total = MoneyXAF.zero();
  const lineFeesXaf: number[] = [];

  for (const item of items) {
    const unitFee = MoneyXAF.of(getPackagingUnitPriceForTier(option, item.sizeTier));
    const lineFee = unitFee.multiply(item.quantity);
    total = total.add(lineFee);
    lineFeesXaf.push(lineFee.toNumber());
  }

  return {
    totalPackagingFeeXaf: total.toNumber(),
    lineFeesXaf,
  };
}
