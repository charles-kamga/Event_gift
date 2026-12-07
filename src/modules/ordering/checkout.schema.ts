import 'server-only';
import { z } from 'zod';
import { PAYMENT_OPERATORS } from '@/shared/domain/order-state';
import { PACKAGING_MOTIF_CODES } from '@/shared/domain/packaging-motifs';
import { PhoneNumberCM } from '@/shared/domain/phone-cm';
import { DATA_WEBP_PREFIX, MAX_RECEIPT_WEBP_BYTES } from '@/shared/security/webp';

export const checkoutItemSchema = z
  .object({
    productId: z.string().trim().min(1, 'Identifiant produit requis.'),
    quantity: z
      .number()
      .int('La quantité doit être un nombre entier.')
      .min(1, 'La quantité minimale est 1.')
      .max(50, 'Maximum 50 unités par article.'),
    packagingSize: z
      .enum(['NONE', 'SMALL', 'MEDIUM', 'LARGE'])
      .optional()
      .default('NONE'),
    packagingMotifCode: z
      .enum(PACKAGING_MOTIF_CODES)
      .nullable()
      .optional()
      .default(null),
  })
  .strip();

const optionalReceiptDataUrlSchema = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine(
    (v) =>
      v === null ||
      (v.startsWith(DATA_WEBP_PREFIX) && v.length <= MAX_RECEIPT_WEBP_BYTES * 2),
    {
      message: 'La capture du reçu doit être une image WebP compressée (≤ 150 Ko).',
    }
  );

const optionalSmsReferenceSchema = z
  .string()
  .trim()
  .max(120, 'La référence SMS ne doit pas dépasser 120 caractères.')
  .nullable()
  .optional()
  .transform((v) => (v && v.length > 0 ? v : null));

/**
 * Schema strict de commande WhatsApp (RG-01) :
 * - .strip() ignore explicitement tout champ tarifaire (unitPriceXaf, totalXaf, fees...)
 *   ainsi que toute option d'emballage ou de livraison injectee par le client.
 */
export const checkoutSchema = z
  .object({
    items: z
      .array(checkoutItemSchema)
      .min(1, 'Votre panier est vide.')
      .max(50, 'Maximum 50 articles différents par commande.'),
    customerName: z
      .string()
      .trim()
      .min(2, 'Veuillez indiquer votre nom complet (minimum 2 caractères).')
      .max(120, 'Le nom complet est trop long.'),
    customerNote: z
      .string()
      .trim()
      .max(280, 'La note ne doit pas dépasser 280 caractères.')
      .nullable()
      .optional()
      .transform((v) => (v && v.length > 0 ? v : null)),
    wantsDelivery: z.boolean().optional().default(false),
    idempotencyKey: z
      .string()
      .trim()
      .min(32, "Clé d'idempotence invalide (minimum 32 caractères / UUID requis).")
      .max(128, "Clé d'idempotence trop longue.")
      .regex(/^[a-zA-Z0-9_-]+$/, "Format de clé d'idempotence invalide."),
    website: z.string().max(200).optional(),
  })
  .strip();

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const retryPaymentSchema = z
  .object({
    operator: z.enum(PAYMENT_OPERATORS, {
      errorMap: () => ({
        message: 'Opérateur Mobile Money invalide (Orange Money ou MTN Mobile Money).',
      }),
    }),
    payerPhone: z
      .string()
      .trim()
      .refine((val) => PhoneNumberCM.isValid(val), {
        message: 'Numéro camerounais invalide. Format attendu : +237 6XX XX XX XX.',
      }),
    smsReference: optionalSmsReferenceSchema,
    receiptImageDataUrl: optionalReceiptDataUrlSchema,
    idempotencyKey: z
      .string()
      .trim()
      .min(32, "Clé d'idempotence invalide (minimum 32 caractères / UUID requis).")
      .max(128, "Clé d'idempotence trop longue.")
      .regex(/^[a-zA-Z0-9_-]+$/, "Format de clé d'idempotence invalide."),
    website: z.string().max(200).optional(),
  })
  .strip();

export type RetryPaymentInput = z.infer<typeof retryPaymentSchema>;

export const sandboxSimulateSchema = z
  .object({
    trackingToken: z.string().trim().min(1, 'Jeton de suivi requis.'),
    outcome: z.enum(['SUCCESS', 'FAILED']),
  })
  .strip();
