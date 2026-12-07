import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import crypto from 'node:crypto';
import { GET as getReceiptRoute } from '@/app/api/admin/receipts/[paymentId]/route';
import { GET as getInvoicePdfRoute } from '@/app/api/invoices/[token]/pdf/route';
import { assertOwnerAdminAction, getAdminSession, UnauthorizedOwnerError } from '@/modules/admin/admin-auth';
import {
  advanceOrderStatusAction,
  createCategoryAction,
  createProductAction,
  deleteCategoryAction,
  deleteProductAction,
  revokeOtherAdminSessionsAction,
  signInAdminAction,
  signOutAdminAction,
  updateCategoryAction,
  updateStoreSettingsAction,
  uploadProductImageAction,
  verifyDirectPaymentAction,
} from '@/modules/admin/admin.actions';
import { hasValidWebpMagicBytes, isValidImagePathValue, MAX_WEBP_IMAGE_BYTES } from '@/modules/admin/admin-schemas';
import { adminService } from '@/modules/admin/admin.service';
import {
  createWhatsAppOrder,
  getPublicOrderByToken,
  resetCheckoutIdempotencyKeys,
} from '@/modules/ordering/ordering.service';
import {
  ADMIN_SESSION_COOKIE,
  generateAdminSessionCredentials,
  parseAndVerifyAdminSessionCookie,
} from '@/shared/auth/admin-session';
import { resetLocalStore } from '@/shared/data/local-store';
import { commerceRepo } from '@/shared/data/repository';
import { SEED_CATEGORIES, SEED_PRODUCTS } from '@/shared/data/seed-data';

const mockState = vi.hoisted(() => ({
  cookies: new Map<string, string>(),
  headers: new Map<string, string>([
    ['x-forwarded-for', '198.51.100.77'],
    ['user-agent', 'Mozilla/5.0 (Linux; Android 14) Chrome/131.0'],
  ]),
}));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => {
      const val = mockState.cookies.get(name);
      return val !== undefined ? { name, value: val } : undefined;
    },
    set: (name: string, value: string) => {
      mockState.cookies.set(name, value);
    },
    delete: (name: string) => {
      mockState.cookies.delete(name);
    },
  }),
  headers: async () => new Headers(Array.from(mockState.headers.entries())),
}));

describe('Securite Back-Office Exclusif Dr Kengne (ADR-0005, MAJEUR-07)', () => {
  const savedEnv = { ...process.env };

  beforeEach(() => {
    resetLocalStore();
    resetCheckoutIdempotencyKeys();
    mockState.cookies.clear();
  });

  afterEach(() => {
    process.env = { ...savedEnv };
  });

  it('refuse fail-closed getAdminSession et toutes les Server Actions en production sans Supabase Auth', async () => {
    process.env.VERCEL_ENV = 'production';
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    const session = await getAdminSession();
    expect(session).toBeNull();
    await expect(assertOwnerAdminAction()).rejects.toThrow(UnauthorizedOwnerError);

    const settingsRes = await updateStoreSettingsAction({
      storeName: 'Pirate Shop',
      tagline: 'Test',
      whatsappPhone: '+237699000000',
      orangeMoneyPhone: '+237699000000',
      mtnMomoPhone: '+237677000000',
      invoiceFooterNote: 'Note',
    });
    expect(settingsRes.ok).toBe(false);
    if (!settingsRes.ok) {
      expect(settingsRes.code).toBe('UNAUTHORIZED_OWNER');
    }

    const createRes = await createProductAction({
      categoryId: SEED_CATEGORIES[0]!.id,
      name: 'Produit pirate',
      description: 'Description valide pour test',
      unitPriceXaf: 10000,
      sizeTier: 'MEDIUM',
      isFragile: false,
      isWeddingGift: false,
      isFeatured: false,
      isActive: true,
    });
    expect(createRes.ok).toBe(false);

    const statusRes = await advanceOrderStatusAction({
      orderId: '00000000-0000-0000-0000-000000000000',
      nextStatus: 'SHIPPED',
    });
    expect(statusRes.ok).toBe(false);

    const verifyRes = await verifyDirectPaymentAction({
      orderId: '00000000-0000-0000-0000-000000000000',
      decision: 'APPROVE',
    });
    expect(verifyRes.ok).toBe(false);

    const catCreateRes = await createCategoryAction({
      name: 'Catégorie pirate',
      description: 'Test',
    });
    expect(catCreateRes.ok).toBe(false);

    const catUpdateRes = await updateCategoryAction({
      id: SEED_CATEGORIES[0]!.id,
      name: 'Catégorie piratée',
    });
    expect(catUpdateRes.ok).toBe(false);

    const catDeleteRes = await deleteCategoryAction({
      id: SEED_CATEGORIES[0]!.id,
    });
    expect(catDeleteRes.ok).toBe(false);
  });

  it('rejette cote serveur tout fichier non-WebP (magic bytes falsifies) ou depassant 200 Ko', async () => {
    const fakePngBytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    expect(hasValidWebpMagicBytes(fakePngBytes)).toBe(false);

    await expect(
      adminService.uploadWebpImageBuffer(fakePngBytes, 'products', 'fake-png')
    ).rejects.toThrow(/WebP/i);

    const oversizedWebp = new Uint8Array(MAX_WEBP_IMAGE_BYTES + 1);
    // Magic bytes RIFF....WEBP
    oversizedWebp.set([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50], 0);
    expect(hasValidWebpMagicBytes(oversizedWebp)).toBe(true);

    await expect(
      adminService.uploadWebpImageBuffer(oversizedWebp, 'products', 'too-big')
    ).rejects.toThrow(/200 Ko/i);

    // Server Action FormData avec fichier spoofé image/webp contenant des octets PNG
    const formData = new FormData();
    formData.set('file', new File([fakePngBytes], 'spoof.webp', { type: 'image/webp' }));
    const uploadRes = await uploadProductImageAction(formData);
    expect(uploadRes.ok).toBe(false);

    // Validation chemin image (bloque traversal '..' et '\' et protocoles non-https)
    expect(isValidImagePathValue('/images/ok.webp')).toBe(true);
    expect(isValidImagePathValue('/images/..\\evil.webp')).toBe(false);
    expect(isValidImagePathValue('javascript:alert(1)')).toBe(false);
    expect(isValidImagePathValue('http://insecure.example/a.webp')).toBe(false);
  });

  it('cree un produit avec sizeTier et isFragile en mode dev local', async () => {
    const res = await createProductAction({
      categoryId: SEED_CATEGORIES[0]!.id,
      name: 'Cafetière Expresso Mariage',
      description: 'Cafetière inox 15 bars idéale pour cadeau de mariage à Yaoundé.',
      unitPriceXaf: 72000,
      sizeTier: 'LARGE',
      isFragile: true,
      isWeddingGift: true,
      isFeatured: false,
      isActive: true,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.unitPriceXaf).toBe(72000);
      expect(res.data.sizeTier).toBe('LARGE');
      expect(res.data.isFragile).toBe(true);
    }
  });

  it('Trace des commandes WhatsApp dans /admin : confirmation 1 clic -> PAID sans facture PDF & annulation sans gestion de stock', async () => {
    const blenderId = SEED_PRODUCTS[2]!.id;

    // 1. Commande WhatsApp creee -> PENDING_PAYMENT, trace presente dans /admin, aucune facture PDF (410)
    const checkoutA = await createWhatsAppOrder({
      items: [{ productId: blenderId, quantity: 1 }],
      customerName: 'Nadine Fouda',
      customerNote: 'Je vous écris tout de suite sur WhatsApp.',
      idempotencyKey: crypto.randomUUID(),
    });
    expect(checkoutA.order.status).toBe('PENDING_PAYMENT');
    expect(checkoutA.order.packagingFeeXaf).toBe(0);
    expect(checkoutA.order.deliveryFeeXaf).toBe(0);
    expect(checkoutA.order.totalXaf).toBe(35000);
    expect(checkoutA.whatsappUrl).toContain('https://wa.me/237');

    const pdfDisabledRes = await getInvoicePdfRoute();
    expect(pdfDisabledRes.status).toBe(410);

    // 2. Confirmation en 1 clic par Dr Kengne dans /admin (PENDING_PAYMENT -> PAID, sans facture)
    const dashboardBefore = await adminService.getDashboardData();
    expect(dashboardBefore.kpis.awaitingVerificationCount).toBeGreaterThanOrEqual(1);
    const adminOrderA = dashboardBefore.orders.find(
      (o) => o.orderNumber === checkoutA.order.orderNumber
    )!;
    expect(adminOrderA).toBeDefined();

    const confirmRes = await advanceOrderStatusAction({
      orderId: adminOrderA.id,
      nextStatus: 'PAID',
    });
    expect(confirmRes.ok).toBe(true);
    if (confirmRes.ok) {
      expect(confirmRes.data.status).toBe('PAID');
      expect(confirmRes.data.invoice).toBeNull();
    }

    // 3. Seconde commande WhatsApp annulee dans /admin -> CANCELLED
    const checkoutB = await createWhatsAppOrder({
      items: [{ productId: blenderId, quantity: 2 }],
      customerName: 'Client Annulation',
      idempotencyKey: crypto.randomUUID(),
    });

    const adminOrderB = (await adminService.getDashboardData()).orders.find(
      (o) => o.orderNumber === checkoutB.order.orderNumber
    )!;
    const cancelRes = await advanceOrderStatusAction({
      orderId: adminOrderB.id,
      nextStatus: 'CANCELLED',
    });
    expect(cancelRes.ok).toBe(true);
    if (cancelRes.ok) {
      expect(cancelRes.data.status).toBe('CANCELLED');
    }
    expect((await getPublicOrderByToken(checkoutB.trackingToken))?.status).toBe('CANCELLED');

    // Route protegee de lecture de recu reste fail-closed en production sans session
    process.env.VERCEL_ENV = 'production';
    const unauthReceiptRes = await getReceiptRoute(
      new Request('http://localhost:3000/api/admin/receipts/00000000-0000-0000-0000-000000000000'),
      { params: Promise.resolve({ paymentId: '00000000-0000-0000-0000-000000000000' }) }
    );
    expect(unauthReceiptRes.status).toBe(401);
    delete process.env.VERCEL_ENV;
  });

  it('Gestion autonome du catalogue par Dr Kengne : creation/renommage/suppression de categories et produits lies', async () => {
    // 1. Creation d'une nouvelle categorie par la cliente
    const catRes = await createCategoryAction({
      name: 'Arts de la Table',
      description: 'Services de vaisselle et verres pour cadeaux de mariage.',
    });
    expect(catRes.ok).toBe(true);
    if (!catRes.ok) return;
    const categoryId = catRes.data.id;
    expect(catRes.data.slug).toBe('arts-de-la-table');

    // 2. Renommage de la categorie
    const renameRes = await updateCategoryAction({
      id: categoryId,
      name: 'Arts de la Table & Vaisselle',
    });
    expect(renameRes.ok).toBe(true);
    if (renameRes.ok) {
      expect(renameRes.data.name).toBe('Arts de la Table & Vaisselle');
    }

    // 3. Ajout d'un produit dans cette nouvelle categorie
    const prodRes = await createProductAction({
      categoryId,
      name: 'Service de Table Doré 24 Pièces',
      description: 'Coffret complet en porcelaine fine liseré or pour jeunes mariés.',
      unitPriceXaf: 48000,
      sizeTier: 'MEDIUM',
      isFragile: true,
      isWeddingGift: true,
      isFeatured: true,
      isActive: true,
    });
    expect(prodRes.ok).toBe(true);
    if (!prodRes.ok) return;
    expect(prodRes.data.categoryName).toBe('Arts de la Table & Vaisselle');

    // 4. Suppression de la categorie impossible tant qu'elle contient un produit
    const blockedDelete = await deleteCategoryAction({ id: categoryId });
    expect(blockedDelete.ok).toBe(false);

    // 5. Suppression du produit puis suppression reussie de la categorie vide
    const delProd = await deleteProductAction({ id: prodRes.data.id });
    expect(delProd.ok).toBe(true);

    const allowedDelete = await deleteCategoryAction({ id: categoryId });
    expect(allowedDelete.ok).toBe(true);
  });

  it('filtre les idees cadeaux d evenements via eventGiftOnly et l alias retrocompatible weddingOnly', async () => {
    const { getCachedProducts } = await import('@/modules/catalog/catalog.service');

    // Cree un article non marque comme idee cadeau pour verifier le filtrage
    const catList = await import('@/shared/data/repository').then((m) =>
      m.commerceRepo.listCategories(false)
    );
    const firstCat = catList[0]!;

    const standardProd = await createProductAction({
      categoryId: firstCat.id,
      name: 'Multiprise Parafoudre Bureau 6 Prises',
      description: 'Protection electrique standard pour equipements domestiques.',
      unitPriceXaf: 9500,
      sizeTier: 'SMALL',
      isFragile: false,
      isWeddingGift: false,
      isFeatured: false,
      isActive: true,
    });
    expect(standardProd.ok).toBe(true);

    const allActive = await getCachedProducts();
    const eventOnly = await getCachedProducts({ eventGiftOnly: true });
    const legacyWeddingOnly = await getCachedProducts({ weddingOnly: true });

    expect(allActive.length).toBeGreaterThan(eventOnly.length);
    expect(eventOnly.every((p) => p.isWeddingGift)).toBe(true);
    expect(legacyWeddingOnly.map((p) => p.id)).toEqual(eventOnly.map((p) => p.id));
  });

  it('Session persistante 90j : connexion, revocation d autres appareils, logout serveur et blocage brute-force (ADR-0006)', async () => {
    process.env.ADMIN_PASSWORD = 'dr-kengne-strong-pass';
    process.env.ADMIN_SESSION_SECRET = 'session-hmac-secret-test-key';

    // 1. Brute-force : 5 echecs -> verrouillage 5 min persistant en base
    for (let i = 0; i < 5; i += 1) {
      const failRes = await signInAdminAction({ password: 'wrong-password' });
      expect(failRes.ok).toBe(false);
    }
    const lockedRes = await signInAdminAction({ password: 'dr-kengne-strong-pass' });
    expect(lockedRes.ok).toBe(false);
    if (!lockedRes.ok) {
      expect(lockedRes.error).toContain('Trop de tentatives');
    }

    // 2. Autre IP : connexion valide -> cookie signe v2 + session en base
    mockState.headers.set('x-forwarded-for', '198.51.100.88');
    const loginRes = await signInAdminAction({ password: 'dr-kengne-strong-pass' });
    expect(loginRes.ok).toBe(true);

    const rawCookie = mockState.cookies.get(ADMIN_SESSION_COOKIE);
    expect(rawCookie).toMatch(/^v2\./);
    const parsedCookie = await parseAndVerifyAdminSessionCookie(rawCookie);
    expect(parsedCookie).not.toBeNull();

    // Un cookie altere est rejete
    const tamperedCookie = `${rawCookie}tamper`;
    expect(await parseAndVerifyAdminSessionCookie(tamperedCookie)).toBeNull();

    const session = await getAdminSession();
    expect(session?.mode).toBe('session-db');
    expect(session?.sessionId).toBe(parsedCookie?.sessionId);

    // 3. Ajout d une seconde session (ex: autre telephone), puis revocation a distance
    const otherCreds = await generateAdminSessionCredentials();
    await commerceRepo.createAdminSession({
      id: otherCreds.sessionId,
      tokenHash: otherCreds.tokenHash,
      label: 'Safari · iPhone',
      userAgent: 'Safari',
      ipHint: '198.51.100.99',
      expiresAt: otherCreds.expiresAtIso,
    });
    expect((await commerceRepo.listActiveAdminSessions()).length).toBe(2);

    const revokeRes = await revokeOtherAdminSessionsAction();
    expect(revokeRes.ok).toBe(true);
    if (revokeRes.ok) {
      expect(revokeRes.data.revokedCount).toBe(1);
      expect(revokeRes.data.remainingSessions.length).toBe(1);
      expect(revokeRes.data.remainingSessions[0]?.isCurrent).toBe(true);
    }

    // 4. Logout : revoque la session courante en base + supprime le cookie
    await expect(signOutAdminAction()).rejects.toThrow();
    expect(mockState.cookies.get(ADMIN_SESSION_COOKIE)).toBeUndefined();
    expect(await commerceRepo.findActiveAdminSessionByTokenHash(parsedCookie!.randomSecret)).toBeNull();
    expect((await commerceRepo.listActiveAdminSessions()).length).toBe(0);

    // Meme si le client rejoue l'ancien cookie apres logout, getAdminSession() le refuse !
    mockState.cookies.set(ADMIN_SESSION_COOKIE, rawCookie!);
    expect(await getAdminSession()).toBeNull();
  });
});
