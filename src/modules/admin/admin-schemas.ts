import { z } from 'zod';
import { ORDER_STATUSES } from '@/shared/domain/order-state';
import { PRODUCT_SIZE_TIERS } from '@/shared/domain/packaging-matrix';
import { PhoneNumberCM } from '@/shared/domain/phone-cm';
import {
  DATA_WEBP_PREFIX,
  estimateBase64Bytes,
  hasValidWebpMagicBytes,
  MAX_PRODUCT_WEBP_BYTES,
} from '@/shared/security/webp';

export const MAX_WEBP_IMAGE_BYTES = MAX_PRODUCT_WEBP_BYTES;
export { hasValidWebpMagicBytes };

export function slugifyProductName(raw: string): string {
  const normalized = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

  return normalized || 'produit';
}

export function isValidImagePathValue(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;

  if (trimmed.startsWith('/')) {
    return (
      !trimmed.includes('..') &&
      !trimmed.includes('\\') &&
      !trimmed.startsWith('//') &&
      trimmed.length <= 512
    );
  }

  if (trimmed.startsWith(DATA_WEBP_PREFIX)) {
    const base64Part = trimmed.slice(DATA_WEBP_PREFIX.length);
    const bytes = estimateBase64Bytes(base64Part);
    return bytes > 0 && bytes <= MAX_WEBP_IMAGE_BYTES;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && trimmed.length <= 1024;
  } catch {
    return false;
  }
}

const optionalImagePathSchema = z
  .string()
  .nullable()
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null) return null;
    const trimmed = val.trim();
    return trimmed.length === 0 ? null : trimmed;
  })
  .refine((val) => val === undefined || val === null || isValidImagePathValue(val), {
    message:
      'Image invalide : utilisez une URL HTTPS, un chemin relatif ou une image WebP compressée ≤ 200 Ko.',
  });

const xafIntegerSchema = z
  .number({ invalid_type_error: 'Le montant FCFA doit être un entier.' })
  .int('Le montant FCFA (XAF) doit être un nombre entier sans décimales.')
  .min(0, 'Le montant FCFA ne peut pas être négatif.')
  .max(100_000_000, 'Montant FCFA hors limite autorisée.');

const cmPhoneSchema = z
  .string()
  .trim()
  .refine((val) => PhoneNumberCM.isValid(val), {
    message: 'Numéro camerounais invalide (format attendu : +237 6XX XX XX XX).',
  })
  .transform((val) => PhoneNumberCM.parse(val).e164);

export const updateStoreSettingsSchema = z.object({
  storeName: z
    .string()
    .trim()
    .min(2, 'Le nom commercial doit contenir au moins 2 caractères.')
    .max(120, 'Le nom commercial ne doit pas dépasser 120 caractères.'),
  tagline: z
    .string()
    .trim()
    .max(240, 'Le slogan ne doit pas dépasser 240 caractères.'),
  whatsappPhone: z
    .string()
    .trim()
    .refine((val) => PhoneNumberCM.isValid(val), {
      message: 'Numéro WhatsApp camerounais invalide (format attendu : +237 6XX XX XX XX).',
    })
    .transform((val) => PhoneNumberCM.parse(val).e164),
  orangeMoneyPhone: z
    .string()
    .trim()
    .refine((val) => PhoneNumberCM.isValid(val), {
      message: 'Numéro Orange Money camerounais invalide (format attendu : +237 6XX XX XX XX).',
    })
    .transform((val) => PhoneNumberCM.parse(val).e164),
  orangeMoneyName: z
    .string()
    .trim()
    .max(60, 'Le nom destinataire Orange Money ne doit pas dépasser 60 caractères.')
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  mtnMomoPhone: z
    .string()
    .trim()
    .refine((val) => PhoneNumberCM.isValid(val), {
      message: 'Numéro MTN Mobile Money camerounais invalide (format attendu : +237 6XX XX XX XX).',
    })
    .transform((val) => PhoneNumberCM.parse(val).e164),
  mtnMomoName: z
    .string()
    .trim()
    .max(60, 'Le nom destinataire MTN MoMo ne doit pas dépasser 60 caractères.')
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  logoPath: optionalImagePathSchema,
  invoiceFooterNote: z
    .string()
    .trim()
    .max(400, 'La mention pied de facture ne doit pas dépasser 400 caractères.'),
});

export type UpdateStoreSettingsInput = z.input<typeof updateStoreSettingsSchema>;

export const createProductSchema = z.object({
  categoryId: z.string().trim().min(1, 'Veuillez choisir une catégorie.'),
  name: z
    .string()
    .trim()
    .min(2, 'Le nom du produit doit contenir au moins 2 caractères.')
    .max(140, 'Le nom du produit ne doit pas dépasser 140 caractères.'),
  slug: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((val) => (val && val.length > 0 ? slugifyProductName(val) : undefined)),
  description: z
    .string()
    .trim()
    .min(5, 'Ajoutez une description courte (au moins 5 caractères).')
    .max(2000, 'La description ne doit pas dépasser 2000 caractères.'),
  unitPriceXaf: xafIntegerSchema,
  sizeTier: z.enum(PRODUCT_SIZE_TIERS, {
    errorMap: () => ({ message: 'Veuillez préciser la taille du produit.' }),
  }),
  isFragile: z.boolean().default(false),
  imagePath: optionalImagePathSchema,
  isWeddingGift: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export type CreateProductInput = z.input<typeof createProductSchema>;

export const updateProductSchema = z.object({
  id: z.string().trim().min(1, 'Identifiant produit manquant.'),
  categoryId: z.string().trim().min(1).optional(),
  name: z
    .string()
    .trim()
    .min(2, 'Le nom du produit doit contenir au moins 2 caractères.')
    .max(140, 'Le nom du produit ne doit pas dépasser 140 caractères.')
    .optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .transform((val) => slugifyProductName(val))
    .optional(),
  description: z
    .string()
    .trim()
    .min(5, 'La description doit contenir au moins 5 caractères.')
    .max(2000)
    .optional(),
  unitPriceXaf: xafIntegerSchema.optional(),
  sizeTier: z.enum(PRODUCT_SIZE_TIERS).optional(),
  isFragile: z.boolean().optional(),
  imagePath: optionalImagePathSchema,
  isWeddingGift: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export type UpdateProductInput = z.input<typeof updateProductSchema>;

export const deleteProductSchema = z.object({
  id: z.string().trim().min(1, 'Identifiant produit manquant.'),
});

export const createCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Le nom de catégorie doit contenir au moins 2 caractères.')
    .max(80, 'Le nom de catégorie ne doit pas dépasser 80 caractères.'),
  slug: z
    .string()
    .trim()
    .max(90)
    .optional()
    .transform((val) => (val && val.length > 0 ? slugifyProductName(val) : undefined)),
  description: z
    .string()
    .trim()
    .max(300, 'La description ne doit pas dépasser 300 caractères.')
    .default(''),
  displayOrder: z
    .number({ invalid_type_error: "L'ordre d'affichage doit être un entier." })
    .int()
    .min(0)
    .max(9999)
    .optional(),
  isActive: z.boolean().default(true),
});

export type CreateCategoryInput = z.input<typeof createCategorySchema>;

export const updateCategorySchema = z.object({
  id: z.string().trim().min(1, 'Identifiant de catégorie manquant.'),
  name: z
    .string()
    .trim()
    .min(2, 'Le nom de catégorie doit contenir au moins 2 caractères.')
    .max(80)
    .optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(90)
    .transform((val) => slugifyProductName(val))
    .optional(),
  description: z.string().trim().max(300).optional(),
  displayOrder: z.number().int().min(0).max(9999).optional(),
  isActive: z.boolean().optional(),
});

export type UpdateCategoryInput = z.input<typeof updateCategorySchema>;

export const deleteCategorySchema = z.object({
  id: z.string().trim().min(1, 'Identifiant de catégorie manquant.'),
});

export const updatePackagingOptionSchema = z.object({
  id: z.string().trim().min(1, "Identifiant d'option d'emballage manquant."),
  name: z
    .string()
    .trim()
    .min(2, "Le nom de l'option doit contenir au moins 2 caractères.")
    .max(100, "Le nom de l'option ne doit pas dépasser 100 caractères."),
  description: z
    .string()
    .trim()
    .max(300, 'La description ne doit pas dépasser 300 caractères.'),
  priceSmallXaf: xafIntegerSchema,
  priceMediumXaf: xafIntegerSchema,
  priceLargeXaf: xafIntegerSchema,
  supportsGiftMessage: z.boolean(),
  isActive: z.boolean(),
});

export type UpdatePackagingOptionInput = z.input<typeof updatePackagingOptionSchema>;

export const updateDeliveryZoneSchema = z.object({
  id: z.string().trim().min(1, 'Identifiant de zone manquant.'),
  zoneName: z
    .string()
    .trim()
    .min(2, 'Le nom de zone doit contenir au moins 2 caractères.')
    .max(120, 'Le nom de zone ne doit pas dépasser 120 caractères.'),
  neighborhoodsHint: z
    .string()
    .trim()
    .max(300, 'La liste des quartiers ne doit pas dépasser 300 caractères.'),
  feeXaf: xafIntegerSchema,
  isIntercity: z.boolean().optional(),
  isActive: z.boolean(),
});

export type UpdateDeliveryZoneInput = z.input<typeof updateDeliveryZoneSchema>;

export const advanceOrderStatusSchema = z.object({
  orderId: z.string().trim().min(1, 'Identifiant de commande manquant.'),
  nextStatus: z.enum(ORDER_STATUSES),
});

export type AdvanceOrderStatusInput = z.input<typeof advanceOrderStatusSchema>;

export const verifyDirectPaymentSchema = z.object({
  orderId: z.string().trim().min(1, 'Identifiant de commande manquant.'),
  decision: z.enum(['APPROVE', 'REJECT']),
});

export type VerifyDirectPaymentInput = z.input<typeof verifyDirectPaymentSchema>;
