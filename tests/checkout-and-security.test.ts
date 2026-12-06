import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import crypto from 'node:crypto';
import { POST as checkoutRoute } from '@/app/api/checkout/route';
import { GET as getHealthRoute } from '@/app/api/health/route';
import { unlockRecapOrderAction } from '@/app/(storefront)/suivi/[token]/actions';
import {
  GET as getInvoicePdfRoute,
  POST as postInvoicePdfRoute,
} from '@/app/api/invoices/[token]/pdf/route';
import { POST as simulateSandboxRoute } from '@/app/api/payments/sandbox/simulate/route';
import { POST as paymentWebhookRoute } from '@/app/api/webhooks/payment/route';
import {
  createWhatsAppOrder,
  getInvoicePdfForToken,
  getPublicOrderByToken,
  OrderStateConflictError,
  resetCheckoutIdempotencyKeys,
  ValidationError,
} from '@/modules/ordering/ordering.service';
import { resetLocalStore } from '@/shared/data/local-store';
import { commerceRepo } from '@/shared/data/repository';
import {
  SEED_DELIVERY_ZONES,
  SEED_PACKAGING_OPTIONS,
  SEED_PRODUCTS,
} from '@/shared/data/seed-data';
import {
  getNotchPayHashKey,
  getPaymentGatewayMode,
} from '@/shared/supabase/config';

const TV_FRAGILE_LARGE_ID = SEED_PRODUCTS[0]!.id; // 145 000 FCFA
const BLENDER_PRODUCT_ID = SEED_PRODUCTS[2]!.id; // 35 000 FCFA, stock initial 10
const EARBUDS_SMALL_ID = SEED_PRODUCTS[5]!.id; // 22 000 FCFA
const PRESTIGE_PACKAGING_ID = SEED_PACKAGING_OPTIONS[2]!.id;
const YAOUNDE_CENTRAL_ZONE_ID = SEED_DELIVERY_ZONES[1]!.id;

describe('Flux de commande WhatsApp : liste de paiement + total hors livraison/emballage & sans facture PDF', () => {
  const savedEnv = { ...process.env };

  beforeEach(() => {
    resetLocalStore();
    resetCheckoutIdempotencyKeys();
  });

  afterEach(() => {
    process.env = { ...savedEnv };
  });

  it('RG-01 : recalcule le total serveur uniquement sur les articles et exclut toute livraison, emballage ou prix falsifie', async () => {
    // 1x 22 000 + 2x 35 000 + 1x 145 000 = 237 000 FCFA strictement (emballage = 0, livraison = 0)
    const tamperedPayload = {
      items: [
        { productId: EARBUDS_SMALL_ID, quantity: 1, unitPriceXaf: 100 },
        { productId: BLENDER_PRODUCT_ID, quantity: 2, unitPriceXaf: 100 },
        { productId: TV_FRAGILE_LARGE_ID, quantity: 1, unitPriceXaf: 100 },
      ],
      packagingOptionId: PRESTIGE_PACKAGING_ID,
      deliveryZoneId: YAOUNDE_CENTRAL_ZONE_ID,
      packagingFeeXaf: 15000,
      deliveryFeeXaf: 9000,
      subtotalXaf: 100,
      totalXaf: 100,
      customerName: 'Mme Clarisse Kamga',
      customerNote: 'Disponible cet après-midi sur WhatsApp.',
      idempotencyKey: crypto.randomUUID(),
    };

    const result = await createWhatsAppOrder(tamperedPayload);

    expect(result.trackingToken).toMatch(/^[a-f0-9]{64}$/);
    expect(result.order.status).toBe('PENDING_PAYMENT');
    expect(result.order.subtotalXaf).toBe(237000);
    expect(result.order.packagingFeeXaf).toBe(0);
    expect(result.order.deliveryFeeXaf).toBe(0);
    expect(result.order.totalXaf).toBe(237000);
    expect(result.order.invoice).toBeNull();
    expect(result.order.latestPayment).toBeNull();

    // Le message WhatsApp personnalise resume les choix, le total hors emballage/livraison et redirige vers Dr Kengne
    expect(result.whatsappUrl).toMatch(/^https:\/\/wa\.me\/237\d+\?text=/);
    expect(result.whatsappMessage).toContain(result.order.orderNumber);
    expect(result.whatsappMessage).toContain('237 000 FCFA');
    expect(result.whatsappMessage).toContain('Hors emballage et livraison');
    expect(result.whatsappMessage).toContain('Mme Clarisse Kamga');
  });

  it('POST /api/checkout retourne 201 avec whatsappUrl et conserve les snapshots immuables meme si un prix change apres', async () => {
    const res = await checkoutRoute(
      new Request('http://localhost:3000/api/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.10' },
        body: JSON.stringify({
          items: [{ productId: BLENDER_PRODUCT_ID, quantity: 2 }],
          customerName: 'Hélène Atangana',
          idempotencyKey: crypto.randomUUID(),
        }),
      })
    );

    expect(res.status).toBe(201);
    const json = (await res.json()) as {
      trackingToken: string;
      whatsappUrl: string;
      whatsappMessage: string;
      order: { orderNumber: string; subtotalXaf: number; totalXaf: number };
    };
    expect(json.order.subtotalXaf).toBe(70000);
    expect(json.order.totalXaf).toBe(70000);
    expect(json.whatsappUrl).toContain('https://wa.me/237');

    // Changement ulterieur du prix catalogue : la trace de commande reste figee a 70 000 FCFA
    await commerceRepo.updateProduct(BLENDER_PRODUCT_ID, {
      unitPriceXaf: 99000,
    });
    const publicOrder = await getPublicOrderByToken(json.trackingToken);
    expect(publicOrder?.subtotalXaf).toBe(70000);
    expect(publicOrder?.totalXaf).toBe(70000);
    expect((publicOrder as unknown as Record<string, unknown>).trackingTokenHash).toBeUndefined();
  });

  it('Desactive completement la generation et la delivrance de facture PDF (/api/invoices/[token]/pdf -> 410)', async () => {
    const order = await createWhatsAppOrder({
      items: [{ productId: BLENDER_PRODUCT_ID, quantity: 1 }],
      customerName: 'Jean-Marc Mbarga',
      idempotencyKey: crypto.randomUUID(),
    });

    const pdfData = await getInvoicePdfForToken(order.trackingToken);
    expect(pdfData).toBeNull();

    const routeRes = await getInvoicePdfRoute();
    expect(routeRes.status).toBe(410);
    expect(routeRes.headers.get('cache-control')).toBe('no-store');
  });

  it('POST /api/invoices/[token]/pdf exige la session admin et genere un PDF avec les deux numeros', async () => {
    const order = await createWhatsAppOrder({
      items: [{ productId: BLENDER_PRODUCT_ID, quantity: 1 }],
      customerName: 'Jean-Marc Mbarga',
      idempotencyKey: crypto.randomUUID(),
    });

    process.env.ADMIN_PASSWORD = 'secret-test-password';
    const unauthRes = await postInvoicePdfRoute(
      new Request(`http://localhost:3000/api/invoices/${order.trackingToken}/pdf`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          receivingPhone: '+237699112233',
          sendingPhone: '+237677445566',
        }),
      }),
      { params: Promise.resolve({ token: order.trackingToken }) }
    );
    expect(unauthRes.status).toBe(401);

    delete process.env.ADMIN_PASSWORD;
    (process.env as Record<string, string | undefined>).NODE_ENV = 'development';
    const okRes = await postInvoicePdfRoute(
      new Request(`http://localhost:3000/api/invoices/${order.trackingToken}/pdf`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          receivingPhone: '699112233',
          sendingPhone: '677445566',
        }),
      }),
      { params: Promise.resolve({ token: order.trackingToken }) }
    );
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get('content-type')).toBe('application/pdf');
    const bytes = new Uint8Array(await okRes.arrayBuffer());
    expect(Buffer.from(bytes.slice(0, 5)).toString('ascii')).toBe('%PDF-');
  });

  it('unlockRecapOrderAction exige ADMIN_PASSWORD sans session persistante', async () => {
    const order = await createWhatsAppOrder({
      items: [{ productId: BLENDER_PRODUCT_ID, quantity: 1 }],
      customerName: 'Pauline Ndongo',
      idempotencyKey: crypto.randomUUID(),
    });

    process.env.ADMIN_PASSWORD = 'recap-secret-password';
    const denied = await unlockRecapOrderAction(order.trackingToken, 'mauvais-mdp');
    expect(denied.ok).toBe(false);

    const allowed = await unlockRecapOrderAction(order.trackingToken, 'recap-secret-password');
    expect(allowed.ok).toBe(true);
    if (allowed.ok) {
      expect(allowed.order.orderNumber).toBe(order.order.orderNumber);
    }
  });

  it('Checkout impose la taille reelle du produit, enregistre le choix de livraison et POST PDF somme emballages + livraison', async () => {
    const order = await createWhatsAppOrder({
      items: [
        {
          productId: BLENDER_PRODUCT_ID, // sizeTier = MEDIUM
          quantity: 1,
          packagingSize: 'LARGE', // tentative de taille differente -> impose MEDIUM
          packagingMotifCode: 'OR_ROYAL',
        },
        {
          productId: EARBUDS_SMALL_ID, // sizeTier = SMALL
          quantity: 1,
          packagingSize: 'LARGE', // tentative de taille differente -> impose SMALL
          packagingMotifCode: 'CONFETTIS_FETE',
        },
      ],
      customerName: 'Aline Fouda',
      wantsDelivery: true,
      idempotencyKey: crypto.randomUUID(),
    });

    expect(order.order.items[0]?.packagingSizeSnapshot).toBe('MEDIUM');
    expect(order.order.items[0]?.packagingMotifSnapshot).toBe('Or Royal & Prestige');
    expect(order.order.items[1]?.packagingSizeSnapshot).toBe('SMALL');
    expect(order.order.items[1]?.packagingMotifSnapshot).toBe('Confettis & Fête');
    expect(order.whatsappMessage).toContain('Format moyen — Motif Or Royal & Prestige');
    expect(order.whatsappMessage).toContain('Petit format — Motif Confettis & Fête');
    expect(order.whatsappMessage).toContain('Livraison souhaitée : Oui');

    const fees = {
      [order.order.items[0]!.id]: 2500,
      [order.order.items[1]!.id]: 1500,
    };

    process.env.ADMIN_PASSWORD = 'recap-secret-password';
    const pdfRes = await postInvoicePdfRoute(
      new Request(`http://localhost:3000/api/invoices/${order.trackingToken}/pdf`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          receivingPhone: '+237699000000',
          sendingPhone: '+237677000000',
          itemPackagingFees: fees,
          deliveryFeeXaf: 2000,
          adminPassword: 'recap-secret-password',
        }),
      }),
      { params: Promise.resolve({ token: order.trackingToken }) }
    );
    expect(pdfRes.status).toBe(200);
    const updated = await getPublicOrderByToken(order.trackingToken);
    expect(updated?.packagingFeeXaf).toBe(4000);
    expect(updated?.deliveryFeeXaf).toBe(2000);
    expect(updated?.totalXaf).toBe(35000 + 22000 + 4000 + 2000);
  });

  it('RG-05 : les articles restent commandables sans gestion de stock (12 unites sans blocage)', async () => {
    const first = await createWhatsAppOrder({
      items: [{ productId: BLENDER_PRODUCT_ID, quantity: 12 }],
      customerName: 'Client Sans Stock',
      idempotencyKey: crypto.randomUUID(),
    });
    expect(first.order.status).toBe('PENDING_PAYMENT');
    expect(first.order.totalXaf).toBe(12 * 35000);

    // Une seconde commande du meme article passe toujours : aucun stock n'est decremente.
    const second = await createWhatsAppOrder({
      items: [{ productId: BLENDER_PRODUCT_ID, quantity: 1 }],
      customerName: 'Client Suivant',
      idempotencyKey: crypto.randomUUID(),
    });
    expect(second.order.status).toBe('PENDING_PAYMENT');
  });

  it('RG-05b : refuse toujours une quantite unitaire superieure a 50 (garde-fou anti-abus)', async () => {
    await expect(
      createWhatsAppOrder({
        items: [{ productId: BLENDER_PRODUCT_ID, quantity: 51 }],
        customerName: 'Client Abus',
        idempotencyKey: crypto.randomUUID(),
      })
    ).rejects.toThrow(ValidationError);
  });

  it('RG-06 : bloque les doubles soumissions avec la meme idempotencyKey sans divulguer de PII', async () => {
    const sharedKey = crypto.randomUUID();

    await createWhatsAppOrder({
      items: [{ productId: EARBUDS_SMALL_ID, quantity: 1 }],
      customerName: 'Clarisse Secret',
      customerNote: 'Note privée confidentielle',
      idempotencyKey: sharedKey,
    });

    const duplicateRes = await checkoutRoute(
      new Request('http://localhost:3000/api/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.77' },
        body: JSON.stringify({
          items: [{ productId: EARBUDS_SMALL_ID, quantity: 1 }],
          customerName: 'Autre Client',
          idempotencyKey: sharedKey,
        }),
      })
    );

    expect(duplicateRes.status).toBe(409);
    const text = await duplicateRes.text();
    expect(text).not.toContain('Clarisse Secret');
    expect(text).not.toContain('Note privée confidentielle');

    await expect(
      createWhatsAppOrder({
        items: [{ productId: EARBUDS_SMALL_ID, quantity: 1 }],
        customerName: 'Autre Client',
        idempotencyKey: sharedKey,
      })
    ).rejects.toThrow(OrderStateConflictError);
  });

  it('Valide strictement le nom client (minimum 2 caracteres, sans telephone)', async () => {
    await expect(
      createWhatsAppOrder({
        items: [{ productId: EARBUDS_SMALL_ID, quantity: 1 }],
        customerName: 'A',
        idempotencyKey: crypto.randomUUID(),
      })
    ).rejects.toThrow(ValidationError);

    const ok = await createWhatsAppOrder({
      items: [{ productId: EARBUDS_SMALL_ID, quantity: 1 }],
      customerName: 'Client Valide',
      idempotencyKey: crypto.randomUUID(),
    });
    expect(ok.order.status).toBe('PENDING_PAYMENT');
    expect(ok.order.customerPhone).toBeNull();
  });

  it('Webhook et Sandbox restent proteges fail-closed en production', async () => {
    const unsignedWebhookRes = await paymentWebhookRoute(
      new Request('http://localhost:3000/api/webhooks/payment', {
        method: 'POST',
        body: JSON.stringify({ event: 'payment.complete' }),
      })
    );
    expect(unsignedWebhookRes.status).toBe(401);

    process.env.VERCEL_ENV = 'production';
    delete process.env.PAYMENT_GATEWAY_MODE;
    delete process.env.NOTCHPAY_PUBLIC_KEY;
    delete process.env.NOTCHPAY_HASH_KEY;

    expect(getPaymentGatewayMode()).toBe('direct_deposit');
    expect(() => getNotchPayHashKey()).toThrow();

    process.env.PAYMENT_GATEWAY_MODE = 'sandbox';
    expect(() => getPaymentGatewayMode()).toThrow();

    const simRes = await simulateSandboxRoute(
      new Request('http://localhost:3000/api/payments/sandbox/simulate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          trackingToken: 'a'.repeat(64),
          outcome: 'SUCCESS',
        }),
      })
    );
    expect(simRes.status).toBe(403);
  });

  it('GET /api/health n expose pas le backend sans CRON_SECRET et renvoie 503 en production sans Supabase', async () => {
    const publicRes = await getHealthRoute(new Request('http://localhost:3000/api/health'));
    expect(publicRes.status).toBe(200);
    const publicJson = (await publicRes.json()) as Record<string, unknown>;
    expect(publicJson.status).toBe('ok');
    expect(publicJson.backend).toBeUndefined();

    process.env.VERCEL_ENV = 'production';
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.SUPABASE_SECRET_KEY;
    const prodNoDbRes = await getHealthRoute(new Request('http://localhost:3000/api/health'));
    expect(prodNoDbRes.status).toBe(503);
  });
});
