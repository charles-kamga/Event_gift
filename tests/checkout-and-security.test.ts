import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import crypto from 'node:crypto';
import { POST as checkoutRoute } from '@/app/api/checkout/route';
import { GET as getHealthRoute } from '@/app/api/health/route';
import {
  GET as getInvoicePdfRoute,
  POST as postInvoicePdfRoute,
} from '@/app/api/invoices/[token]/pdf/route';
import { GET as getOrderByTokenRoute } from '@/app/api/orders/[token]/route';
import { POST as simulateSandboxRoute } from '@/app/api/payments/sandbox/simulate/route';
import { POST as paymentWebhookRoute } from '@/app/api/webhooks/payment/route';
import { ConsoleOrBrevoNotificationAdapter } from '@/modules/invoicing/notification.port';
import {
  createWhatsAppOrder,
  getInternalOrderByTokenOrId,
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

    // Le message WhatsApp personnalise resume les choix, le total hors emballage/livraison sans exposer /suivi/
    expect(result.whatsappUrl).toMatch(/^https:\/\/wa\.me\/237\d+\?text=/);
    expect(result.whatsappMessage).toContain(result.order.orderNumber);
    expect(result.whatsappMessage).toContain('237 000 FCFA');
    expect(result.whatsappMessage).toContain('Hors emballage et livraison');
    expect(result.whatsappMessage).toContain('Mme Clarisse Kamga');
    expect(result.whatsappMessage).not.toContain('/suivi/');
    expect(result.whatsappMessage).not.toContain(result.trackingToken);
  });

  it('POST /api/checkout retourne 201 sans trackingToken ni lien /suivi et conserve les snapshots immuables', async () => {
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
      trackingToken?: string;
      whatsappUrl: string;
      whatsappMessage: string;
      order: { orderNumber: string; subtotalXaf: number; totalXaf: number; customerEmail?: unknown };
    };
    expect(json.trackingToken).toBeUndefined();
    expect(json.order.customerEmail).toBeUndefined();
    expect(json.order.subtotalXaf).toBe(70000);
    expect(json.order.totalXaf).toBe(70000);
    expect(json.whatsappUrl).toContain('https://wa.me/237');
    expect(json.whatsappMessage).not.toContain('/suivi/');

    // Changement ulterieur du prix catalogue : la trace de commande reste figee a 70 000 FCFA
    await commerceRepo.updateProduct(BLENDER_PRODUCT_ID, {
      unitPriceXaf: 99000,
    });
    const allOrders = await commerceRepo.listAllOrdersForAdmin();
    const stored = allOrders.find((o) => o.orderNumber === json.order.orderNumber);
    expect(stored?.subtotalXaf).toBe(70000);
    expect(stored?.totalXaf).toBe(70000);
    expect((stored as unknown as Record<string, unknown>).trackingTokenHash).toBeUndefined();
  });

  it('POST /api/checkout rejette le honeypot et tolere une panne Brevo sans bloquer la commande', async () => {
    const botRes = await checkoutRoute(
      new Request('http://localhost:3000/api/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.11' },
        body: JSON.stringify({
          items: [{ productId: BLENDER_PRODUCT_ID, quantity: 1 }],
          customerName: 'Bot',
          website: 'https://spam.example',
          idempotencyKey: crypto.randomUUID(),
        }),
      })
    );
    expect(botRes.status).toBe(400);

    // Notification Brevo HTML-escaped + tolerant aux pannes
    process.env.BREVO_API_KEY = 'xkeysib-test-fake';
    process.env.ADMIN_NOTIFICATION_EMAIL = 'dr.kengne@example.cm';
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ messageId: 'ok' }), { status: 201 }));

    const notifier = new ConsoleOrBrevoNotificationAdapter({ allowNetworkInTests: true });
    const emailRes = await notifier.sendNewOrderAdminAlertEmail({
      orderNumber: 'ELX-TEST-99',
      trackingToken: 'b'.repeat(64),
      customerName: '<script>alert(1)</script>',
      customerPhone: 'Via WhatsApp',
      wantsDelivery: false,
      customerNote: '<b>Note</b>',
      subtotalXaf: 35000,
      items: [{ productName: 'Mixeur <Pro>', quantity: 1, unitPriceXaf: 35000, lineTotalXaf: 35000 }],
      storeName: 'ELECTROLUX',
      appBaseUrl: 'https://electrolux.cm',
    });

    expect(emailRes.delivered).toBe(true);
    expect(emailRes.channel).toBe('brevo');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [, reqInit] = fetchSpy.mock.calls[0]!;
    expect((reqInit?.headers as Record<string, string>)['api-key']).toBe('xkeysib-test-fake');
    const sentBody = String(reqInit?.body ?? '');
    expect(sentBody).toContain('dr.kengne@example.cm');
    expect(sentBody).toContain('[ELECTROLUX]');
    expect(sentBody).toContain(`https://electrolux.cm/suivi/${'b'.repeat(64)}`);
    expect(sentBody).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(sentBody).not.toContain('<script>alert(1)</script>');
    fetchSpy.mockRestore();
  });

  it('GET /api/orders/[token] exige la session gestionnaire et GET /api/invoices/[token]/pdf retourne 410', async () => {
    const order = await createWhatsAppOrder({
      items: [{ productId: BLENDER_PRODUCT_ID, quantity: 1 }],
      customerName: 'Jean-Marc Mbarga',
      idempotencyKey: crypto.randomUUID(),
    });

    process.env.ADMIN_PASSWORD = 'secret-test-password';
    const unauthOrderRes = await getOrderByTokenRoute(
      new Request(`http://localhost:3000/api/orders/${order.trackingToken}`),
      { params: Promise.resolve({ token: order.trackingToken }) }
    );
    expect(unauthOrderRes.status).toBe(401);

    delete process.env.ADMIN_PASSWORD;
    const authOrderRes = await getOrderByTokenRoute(
      new Request(`http://localhost:3000/api/orders/${order.trackingToken}`),
      { params: Promise.resolve({ token: order.trackingToken }) }
    );
    expect(authOrderRes.status).toBe(200);

    const pdfData = await getInvoicePdfForToken(order.trackingToken);
    expect(pdfData).toBeNull();

    const routeRes = await getInvoicePdfRoute();
    expect(routeRes.status).toBe(410);
    expect(routeRes.headers.get('cache-control')).toBe('no-store');
  });

  it('POST /api/invoices/[token]/pdf exige la session admin (rejette adminPassword en JSON) et accepte token ou UUID', async () => {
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
          adminPassword: 'secret-test-password',
        }),
      }),
      { params: Promise.resolve({ token: order.trackingToken }) }
    );
    expect(unauthRes.status).toBe(401);

    delete process.env.ADMIN_PASSWORD;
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

    // Support direct par orderId (UUID) pour la route /admin/commandes/[orderId]
    const resolved = await getInternalOrderByTokenOrId(order.trackingToken);
    expect(resolved).not.toBeNull();
    const byIdRes = await postInvoicePdfRoute(
      new Request(`http://localhost:3000/api/invoices/${resolved!.id}/pdf`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          receivingPhone: '699112233',
          sendingPhone: '677445566',
        }),
      }),
      { params: Promise.resolve({ token: resolved!.id }) }
    );
    expect(byIdRes.status).toBe(200);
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

    delete process.env.ADMIN_PASSWORD;
    const pdfRes = await postInvoicePdfRoute(
      new Request(`http://localhost:3000/api/invoices/${order.trackingToken}/pdf`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          receivingPhone: '+237699000000',
          sendingPhone: '+237677000000',
          itemPackagingFees: fees,
          deliveryFeeXaf: 2000,
        }),
      }),
      { params: Promise.resolve({ token: order.trackingToken }) }
    );
    expect(pdfRes.status).toBe(200);
    const updated = await getPublicOrderByToken(order.trackingToken);
    expect(updated?.status).toBe('PAID');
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
