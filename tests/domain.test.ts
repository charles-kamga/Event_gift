import { describe, expect, it } from 'vitest';
import { SEED_PACKAGING_OPTIONS } from '@/shared/data/seed-data';
import { searchInProducts } from '@/modules/catalog/catalog.service';
import type { ProductDTO } from '@/shared/types/commerce';
import { formatXAF, MoneyXAF } from '@/shared/domain/money-xaf';
import {
  assertValidOrderTransition,
  canTransitionOrderStatus,
  isOrderPaidOrFulfilling,
} from '@/shared/domain/order-state';
import {
  computeOrderPackagingFeeXaf,
  getPackagingUnitPriceForTier,
} from '@/shared/domain/packaging-matrix';
import { PhoneNumberCM, resolveWhatsAppPhoneFromEnv } from '@/shared/domain/phone-cm';

describe('Domaine financier MoneyXAF (RG-02)', () => {
  it('accepte les entiers positifs ou nuls et calcule exactement en XAF', () => {
    const unit = MoneyXAF.of(35000);
    const qtyTotal = unit.multiply(2);
    const total = qtyTotal.add(MoneyXAF.of(3000)).add(MoneyXAF.of(2000));

    expect(qtyTotal.toNumber()).toBe(70000);
    expect(total.toNumber()).toBe(75000);
    expect(total.equals(MoneyXAF.of(75000))).toBe(true);
    expect(MoneyXAF.zero().toNumber()).toBe(0);
    expect(MoneyXAF.fromBigInt(145000n).toNumber()).toBe(145000);
    expect(total.format()).toBe('75 000 FCFA');
    expect(formatXAF(1500)).toBe('1 500 FCFA');
  });

  it('rejette strictement les nombres flottants, negatifs ou invalides', () => {
    expect(() => MoneyXAF.of(35000.5)).toThrow();
    expect(() => MoneyXAF.of(0.01)).toThrow();
    expect(() => MoneyXAF.of(-100)).toThrow();
    expect(() => MoneyXAF.of(Number.NaN)).toThrow();
    expect(() => MoneyXAF.of(Number.POSITIVE_INFINITY)).toThrow();
    expect(() => MoneyXAF.fromBigInt(-1n)).toThrow();
    expect(() => MoneyXAF.of(1000).multiply(1.5)).toThrow();
    expect(() => MoneyXAF.of(1000).multiply(-2)).toThrow();
  });
});

describe('Domaine telephone camerounais PhoneNumberCM (+237)', () => {
  it('normalise les numeros camerounais valides vers E.164 et WhatsApp', () => {
    const p1 = PhoneNumberCM.parse('+237 699 12 34 56');
    expect(p1.e164).toBe('+237699123456');
    expect(p1.local9).toBe('699123456');
    expect(p1.toWhatsAppDigits()).toBe('237699123456');
    expect(p1.formatDisplay()).toBe('+237 699 12 34 56');

    expect(PhoneNumberCM.parse('677001122').e164).toBe('+237677001122');
    expect(PhoneNumberCM.parse('237655443322').e164).toBe('+237655443322');
    expect(PhoneNumberCM.parse('00237 222-33-44-55').e164).toBe('+237222334455');
  });

  it('rejette les numeros non camerounais ou mal formes', () => {
    expect(PhoneNumberCM.isValid('+33612345678')).toBe(false);
    expect(PhoneNumberCM.isValid('12345')).toBe(false);
    expect(PhoneNumberCM.isValid('+237799000000')).toBe(false);
    expect(() => PhoneNumberCM.parse('not-a-phone')).toThrow();
  });
});

describe('Machine a etats commande (RG-07)', () => {
  it('autorise le cycle complet de paiement (Notch Pay + depot prive) et preparation', () => {
    expect(canTransitionOrderStatus('PENDING_PAYMENT', 'PAID')).toBe(true);
    expect(canTransitionOrderStatus('AWAITING_PAYMENT_VERIFICATION', 'PAID')).toBe(true);
    expect(canTransitionOrderStatus('AWAITING_PAYMENT_VERIFICATION', 'PAYMENT_FAILED')).toBe(true);
    expect(canTransitionOrderStatus('PAID', 'IN_PREPARATION')).toBe(true);
    expect(canTransitionOrderStatus('IN_PREPARATION', 'GIFT_WRAPPED')).toBe(true);
    expect(canTransitionOrderStatus('GIFT_WRAPPED', 'READY_TO_SHIP')).toBe(true);
    expect(canTransitionOrderStatus('READY_TO_SHIP', 'SHIPPED')).toBe(true);
    expect(canTransitionOrderStatus('SHIPPED', 'DELIVERED')).toBe(true);

    expect(isOrderPaidOrFulfilling('PENDING_PAYMENT')).toBe(false);
    expect(isOrderPaidOrFulfilling('AWAITING_PAYMENT_VERIFICATION')).toBe(false);
    expect(isOrderPaidOrFulfilling('PAYMENT_FAILED')).toBe(false);
    expect(isOrderPaidOrFulfilling('PAID')).toBe(true);
    expect(isOrderPaidOrFulfilling('DELIVERED')).toBe(true);
  });

  it('interdit strictement de preparer ou expedier une commande non payee', () => {
    expect(() => assertValidOrderTransition('PENDING_PAYMENT', 'SHIPPED')).toThrow(/RG-07/);
    expect(() => assertValidOrderTransition('PENDING_PAYMENT', 'IN_PREPARATION')).toThrow(/RG-07/);
    expect(() => assertValidOrderTransition('PENDING_PAYMENT', 'DELIVERED')).toThrow(/RG-07/);
    expect(() =>
      assertValidOrderTransition('AWAITING_PAYMENT_VERIFICATION', 'IN_PREPARATION')
    ).toThrow(/RG-07/);
    expect(() => assertValidOrderTransition('AWAITING_PAYMENT_VERIFICATION', 'SHIPPED')).toThrow(
      /RG-07/
    );
    expect(() => assertValidOrderTransition('PAYMENT_FAILED', 'PAID')).toThrow(/RG-07/);
    expect(() => assertValidOrderTransition('PAYMENT_FAILED', 'IN_PREPARATION')).toThrow(/RG-07/);
    expect(() => assertValidOrderTransition('DELIVERED', 'CANCELLED')).toThrow(/RG-07/);
  });
});

describe('Grille emballage matriciel size_tier x quality (ELECTROLUX)', () => {
  const noneOpt = SEED_PACKAGING_OPTIONS[0]!;
  const standardOpt = SEED_PACKAGING_OPTIONS[1]!;
  const premiumOpt = SEED_PACKAGING_OPTIONS[2]!;

  it('applique exactement la grille 3 dimensions x 2 qualites en entiers XAF', () => {
    expect(getPackagingUnitPriceForTier(noneOpt, 'SMALL')).toBe(0);
    expect(getPackagingUnitPriceForTier(noneOpt, 'LARGE')).toBe(0);

    expect(getPackagingUnitPriceForTier(standardOpt, 'SMALL')).toBe(1000);
    expect(getPackagingUnitPriceForTier(standardOpt, 'MEDIUM')).toBe(2000);
    expect(getPackagingUnitPriceForTier(standardOpt, 'LARGE')).toBe(3500);

    expect(getPackagingUnitPriceForTier(premiumOpt, 'SMALL')).toBe(2000);
    expect(getPackagingUnitPriceForTier(premiumOpt, 'MEDIUM')).toBe(3500);
    expect(getPackagingUnitPriceForTier(premiumOpt, 'LARGE')).toBe(6000);
  });

  it('somme par article selon size_tier et quantite exacte', () => {
    const res = computeOrderPackagingFeeXaf(premiumOpt, [
      { sizeTier: 'SMALL', quantity: 2 }, // 2 * 2000 = 4000
      { sizeTier: 'MEDIUM', quantity: 1 }, // 1 * 3500 = 3500
      { sizeTier: 'LARGE', quantity: 1 }, // 1 * 6000 = 6000
    ]);
    expect(res.lineFeesXaf).toEqual([4000, 3500, 6000]);
    expect(res.totalPackagingFeeXaf).toBe(13500);

    const freeRes = computeOrderPackagingFeeXaf(noneOpt, [
      { sizeTier: 'LARGE', quantity: 3 },
    ]);
    expect(freeRes.totalPackagingFeeXaf).toBe(0);
    expect(freeRes.lineFeesXaf).toEqual([0]);
  });
});

describe('Recherche catalogue (multi-mots + pertinence + fuzzy)', () => {
  const blender: ProductDTO = {
    id: 'p1',
    categoryId: 'c1',
    categoryName: 'Électroménager Cuisine',
    name: 'Mixeur Blender Haute Puissance 1.5L',
    slug: 'mixeur-blender',
    description: 'Blender 800W pour mariage, anniversaire et crémaillère.',
    unitPriceXaf: 35000,
    sizeTier: 'MEDIUM',
    isFragile: false,
    imagePath: null,
    isWeddingGift: true,
    isFeatured: true,
    isActive: true,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
  };
  const tv: ProductDTO = {
    id: 'p2',
    categoryId: 'c2',
    categoryName: 'Électronique & High-Tech',
    name: 'Téléviseur Smart LED 43" Full HD',
    slug: 'televiseur',
    description: 'Écran bord fin, Wi-Fi intégré, son clair pour le salon.',
    unitPriceXaf: 145000,
    sizeTier: 'LARGE',
    isFragile: true,
    imagePath: null,
    isWeddingGift: true,
    isFeatured: true,
    isActive: true,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
  };

  it('multi-mots en AND : chaque mot doit matcher', () => {
    const products = [blender, tv];
    const res = searchInProducts(products, 'blender mariage');
    expect(res.map((p) => p.id)).toEqual(['p1']);
    const res2 = searchInProducts(products, 'blender tv');
    expect(res2.length).toBe(0);
  });

  it('tri par pertinence : le match nom passe avant le match description', () => {
    const coffee: ProductDTO = {
      ...blender,
      id: 'p3',
      name: 'Machine à Café Expresso Inox',
      description: 'Blender et café pour le petit-déjeuner.',
      slug: 'cafe',
    };
    const res = searchInProducts([coffee, blender, tv], 'blender');
    expect(res.map((p) => p.id)).toEqual(['p1', 'p3']);
  });

  it('fuzzy : une erreur de frappe sur 5+ lettres matche', () => {
    const res = searchInProducts([blender, tv], 'mariagee');
    expect(res.map((p) => p.id)).toEqual(['p1']);
    // « televisseur » est a 1 edition de « televiseur » : le fuzzy le rattrape.
    const res2 = searchInProducts([blender, tv], 'televisseur');
    expect(res2.map((p) => p.id)).toEqual(['p2']);
  });

  it('accent-insensible : recherche normalisee', () => {
    const res = searchInProducts([blender, tv], 'electromenager');
    expect(res.map((p) => p.id)).toEqual(['p1']);
  });
});

describe('Override WhatsApp via WHATSAPP_PHONE (.env)', () => {
  it('utilise WHATSAPP_PHONE normalise en E.164 si defini, sinon le fallback', () => {
    const prev = process.env.WHATSAPP_PHONE;
    try {
      delete process.env.WHATSAPP_PHONE;
      expect(resolveWhatsAppPhoneFromEnv('+237656834958')).toBe('+237656834958');

      process.env.WHATSAPP_PHONE = '699 11 22 33';
      expect(resolveWhatsAppPhoneFromEnv('+237656834958')).toBe('+237699112233');

      process.env.WHATSAPP_PHONE = '   ';
      expect(resolveWhatsAppPhoneFromEnv('+237656834958')).toBe('+237656834958');
    } finally {
      if (prev === undefined) {
        delete process.env.WHATSAPP_PHONE;
      } else {
        process.env.WHATSAPP_PHONE = prev;
      }
    }
  });
});

describe('Identite commerciale ELECTROLUX (absence de toute reference heritee)', () => {
  it('configure ELECTROLUX sur SEED_STORE_SETTINGS, les statuts de commande et le cookie session', async () => {
    const { SEED_STORE_SETTINGS } = await import('@/shared/data/seed-data');
    const { ORDER_STATUS_META } = await import('@/shared/domain/order-state');
    const { ADMIN_SESSION_COOKIE } = await import('@/shared/auth/admin-session');

    expect(SEED_STORE_SETTINGS.storeName).toContain('ELECTROLUX');
    expect(SEED_STORE_SETTINGS.orangeMoneyName).toBe('ELECTROLUX');
    expect(SEED_STORE_SETTINGS.mtnMomoName).toBe('ELECTROLUX');
    expect(SEED_STORE_SETTINGS.logoPath).toBe('/brand/electrolux-logo-transparent.png');
    expect(SEED_STORE_SETTINGS.invoiceFooterNote).toContain('ELECTROLUX');

    expect(ADMIN_SESSION_COOKIE).toBe('electrolux_admin_session');

    for (const meta of Object.values(ORDER_STATUS_META)) {
      expect(meta.description.toLowerCase()).not.toMatch(/event\s*gift/);
    }
  });
});
