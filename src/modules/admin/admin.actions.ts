'use server';

import { revalidatePath } from 'next/cache';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { invalidateCatalogCache } from '@/shared/cache/tags';
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_TTL_SECONDS,
  createAdminSessionToken,
  isAdminPasswordConfigured,
} from '@/shared/auth/admin-session';
import { ORDER_STATUS_META } from '@/shared/domain/order-state';
import { isStrictProductionRuntime } from '@/shared/supabase/config';
import type {
  AdminOrderDTO,
  CategoryDTO,
  DeliveryZoneDTO,
  PackagingOptionDTO,
  ProductDTO,
  StoreSettingsDTO,
} from '@/shared/types/commerce';
import {
  assertOwnerAdminAction,
  clearAdminLoginAttempts,
  getAdminLoginRetryDelaySeconds,
  recordFailedAdminLogin,
  resolveClientKey,
  UnauthorizedOwnerError,
  verifyAdminPassword,
} from './admin-auth';
import {
  advanceOrderStatusSchema,
  createCategorySchema,
  createProductSchema,
  deleteCategorySchema,
  deleteProductSchema,
  MAX_WEBP_IMAGE_BYTES,
  updateCategorySchema,
  updateDeliveryZoneSchema,
  updatePackagingOptionSchema,
  updateProductSchema,
  updateStoreSettingsSchema,
  verifyDirectPaymentSchema,
  type AdvanceOrderStatusInput,
  type CreateCategoryInput,
  type CreateProductInput,
  type UpdateCategoryInput,
  type UpdateDeliveryZoneInput,
  type UpdatePackagingOptionInput,
  type UpdateProductInput,
  type UpdateStoreSettingsInput,
  type VerifyDirectPaymentInput,
} from './admin-schemas';
import { adminService, type UploadedImageResult } from './admin.service';

export type AdminActionResult<T = undefined> =
  | { ok: true; data: T; message: string }
  | { ok: false; error: string; code?: string };

function safeRevalidatePaths(paths: readonly string[]): void {
  for (const route of paths) {
    try {
      revalidatePath(route);
    } catch {
      // Hors contexte requete Next.js (ex: tests unitaires Vitest)
    }
  }
}

function isSafeDomainMessage(message: string): boolean {
  const forbiddenPatterns = /postgres|postgrest|relation "|column "|violates|syntax error|supabase|jwt|pgrst/i;
  return !forbiddenPatterns.test(message) && message.length <= 240;
}

function handleActionError(error: unknown): { ok: false; error: string; code?: string } {
  if (error instanceof UnauthorizedOwnerError) {
    return {
      ok: false,
      error: error.message,
      code: error.code,
    };
  }
  if (error instanceof Error) {
    return {
      ok: false,
      error: isSafeDomainMessage(error.message)
        ? error.message
        : 'Une erreur technique est survenue. Veuillez réessayer.',
    };
  }
  return {
    ok: false,
    error: 'Une erreur inattendue est survenue.',
  };
}

export async function updateStoreSettingsAction(
  input: UpdateStoreSettingsInput
): Promise<AdminActionResult<StoreSettingsDTO>> {
  try {
    await assertOwnerAdminAction();
    const parsed = updateStoreSettingsSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'Paramètres de boutique invalides.',
      };
    }

    const updated = await adminService.updateStoreSettings({
      storeName: parsed.data.storeName,
      tagline: parsed.data.tagline,
      whatsappPhone: parsed.data.whatsappPhone,
      orangeMoneyPhone: parsed.data.orangeMoneyPhone,
      orangeMoneyName: parsed.data.orangeMoneyName,
      mtnMomoPhone: parsed.data.mtnMomoPhone,
      mtnMomoName: parsed.data.mtnMomoName,
      logoPath: parsed.data.logoPath,
      invoiceFooterNote: parsed.data.invoiceFooterNote,
    });
    invalidateCatalogCache();
    safeRevalidatePaths(['/admin', '/', '/catalogue', '/commande']);

    return {
      ok: true,
      data: updated,
      message: 'Identité de la boutique mise à jour.',
    };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function createProductAction(
  input: CreateProductInput
): Promise<AdminActionResult<ProductDTO>> {
  try {
    await assertOwnerAdminAction();
    const parsed = createProductSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'Données produit invalides.',
      };
    }

    const created = await adminService.createProduct(parsed.data);
    invalidateCatalogCache();
    safeRevalidatePaths(['/admin', '/', '/catalogue']);

    return {
      ok: true,
      data: created,
      message: `Produit « ${created.name} » ajouté au catalogue.`,
    };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function updateProductAction(
  input: UpdateProductInput
): Promise<AdminActionResult<ProductDTO>> {
  try {
    await assertOwnerAdminAction();
    const parsed = updateProductSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'Modifications produit invalides.',
      };
    }

    const updated = await adminService.updateProduct(parsed.data);
    invalidateCatalogCache();
    safeRevalidatePaths(['/admin', '/', '/catalogue', `/produit/${updated.slug}`]);

    return {
      ok: true,
      data: updated,
      message: `Produit « ${updated.name} » mis à jour.`,
    };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteProductAction(input: {
  id: string;
}): Promise<AdminActionResult<{ id: string; softDeactivated: boolean }>> {
  try {
    await assertOwnerAdminAction();
    const parsed = deleteProductSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'Identifiant produit invalide.',
      };
    }

    const { softDeactivated } = await adminService.deleteProduct(parsed.data.id);
    invalidateCatalogCache();
    safeRevalidatePaths(['/admin', '/', '/catalogue']);

    return {
      ok: true,
      data: { id: parsed.data.id, softDeactivated },
      message: softDeactivated
        ? 'Produit désactivé (conservé pour préserver l’historique des commandes existantes).'
        : 'Produit supprimé définitivement du catalogue.',
    };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function createCategoryAction(
  input: CreateCategoryInput
): Promise<AdminActionResult<CategoryDTO>> {
  try {
    await assertOwnerAdminAction();
    const parsed = createCategorySchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'Données de catégorie invalides.',
      };
    }

    const created = await adminService.createCategory(parsed.data);
    invalidateCatalogCache();
    safeRevalidatePaths(['/admin', '/', '/catalogue']);

    return {
      ok: true,
      data: created,
      message: `Catégorie « ${created.name} » créée.`,
    };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function updateCategoryAction(
  input: UpdateCategoryInput
): Promise<AdminActionResult<CategoryDTO>> {
  try {
    await assertOwnerAdminAction();
    const parsed = updateCategorySchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'Modifications de catégorie invalides.',
      };
    }

    const updated = await adminService.updateCategory(parsed.data);
    invalidateCatalogCache();
    safeRevalidatePaths(['/admin', '/', '/catalogue']);

    return {
      ok: true,
      data: updated,
      message: `Catégorie « ${updated.name} » mise à jour.`,
    };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteCategoryAction(input: {
  id: string;
}): Promise<AdminActionResult<{ id: string }>> {
  try {
    await assertOwnerAdminAction();
    const parsed = deleteCategorySchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'Identifiant de catégorie invalide.',
      };
    }

    await adminService.deleteCategory(parsed.data.id);
    invalidateCatalogCache();
    safeRevalidatePaths(['/admin', '/', '/catalogue']);

    return {
      ok: true,
      data: { id: parsed.data.id },
      message: 'Catégorie supprimée.',
    };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function updatePackagingOptionAction(
  input: UpdatePackagingOptionInput
): Promise<AdminActionResult<PackagingOptionDTO>> {
  try {
    await assertOwnerAdminAction();
    const parsed = updatePackagingOptionSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Option d'emballage invalide.",
      };
    }

    const updated = await adminService.updatePackagingOption(parsed.data);
    invalidateCatalogCache();
    safeRevalidatePaths(['/admin', '/', '/panier', '/commande']);

    return {
      ok: true,
      data: updated,
      message: `Grille d'emballage « ${updated.name} » mise à jour.`,
    };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function updateDeliveryZoneAction(
  input: UpdateDeliveryZoneInput
): Promise<AdminActionResult<DeliveryZoneDTO>> {
  try {
    await assertOwnerAdminAction();
    const parsed = updateDeliveryZoneSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'Zone de livraison invalide.',
      };
    }

    const updated = await adminService.updateDeliveryZone(parsed.data);
    invalidateCatalogCache();
    safeRevalidatePaths(['/admin', '/', '/panier', '/commande']);

    return {
      ok: true,
      data: updated,
      message: `Zone « ${updated.zoneName} » mise à jour.`,
    };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function verifyDirectPaymentAction(
  input: VerifyDirectPaymentInput
): Promise<AdminActionResult<AdminOrderDTO>> {
  try {
    await assertOwnerAdminAction();
    const parsed = verifyDirectPaymentSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'Demande de validation invalide.',
      };
    }

    const updated = await adminService.verifyDirectPayment(
      parsed.data.orderId,
      parsed.data.decision
    );
    safeRevalidatePaths(['/admin']);

    return {
      ok: true,
      data: updated,
      message:
        parsed.data.decision === 'APPROVE'
          ? `Règlement confirmé pour ${updated.orderNumber}.`
          : `Commande ${updated.orderNumber} refusée : articles remis en stock.`,
    };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function advanceOrderStatusAction(
  input: AdvanceOrderStatusInput
): Promise<AdminActionResult<AdminOrderDTO>> {
  try {
    await assertOwnerAdminAction();
    const parsed = advanceOrderStatusSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'Transition de commande invalide.',
      };
    }

    const updated = await adminService.advanceOrderStatus(
      parsed.data.orderId,
      parsed.data.nextStatus
    );
    if (parsed.data.nextStatus === 'CANCELLED') {
      invalidateCatalogCache();
    }
    safeRevalidatePaths(['/admin']);

    const label = ORDER_STATUS_META[updated.status].label;
    return {
      ok: true,
      data: updated,
      message: `Commande ${updated.orderNumber} passée au statut « ${label} ».`,
    };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function uploadProductImageAction(
  formData: FormData
): Promise<AdminActionResult<UploadedImageResult>> {
  try {
    await assertOwnerAdminAction();

    const fileEntry = formData.get('file');
    if (!(fileEntry instanceof File)) {
      return {
        ok: false,
        error: 'Aucun fichier image WebP reçu.',
      };
    }

    if (fileEntry.type !== 'image/webp') {
      return {
        ok: false,
        error: 'Seul le format WebP (image/webp) est autorisé côté serveur.',
      };
    }

    if (fileEntry.size <= 0 || fileEntry.size > MAX_WEBP_IMAGE_BYTES) {
      return {
        ok: false,
        error: `Taille non conforme (${Math.ceil(fileEntry.size / 1024)} Ko). Limite stricte : 200 Ko.`,
      };
    }

    const rawFolder = formData.get('folder');
    const folder: 'products' | 'branding' = rawFolder === 'branding' ? 'branding' : 'products';
    const rawHint = formData.get('filenameHint');
    const filenameHint =
      typeof rawHint === 'string' && rawHint.trim().length > 0
        ? rawHint.trim()
        : fileEntry.name.replace(/\.[^.]+$/, '') || 'image';

    const bytes = new Uint8Array(await fileEntry.arrayBuffer());
    const uploaded = await adminService.uploadWebpImageBuffer(bytes, folder, filenameHint);

    return {
      ok: true,
      data: uploaded,
      message: `Image WebP enregistrée (${(uploaded.sizeBytes / 1024).toFixed(1)} Ko).`,
    };
  } catch (error) {
    return handleActionError(error);
  }
}

export type AdminLoginResult = { ok: true } | { ok: false; error: string };

const adminLoginSchema = z.object({
  password: z.string().min(1, 'Mot de passe requis.').max(200, 'Mot de passe invalide.'),
});

/**
 * Connexion administrateur : mot de passe unique defini dans `.env`
 * (`ADMIN_PASSWORD`). En cas de succes, un cookie de session signe (HttpOnly)
 * est emis ; aucune session Supabase n'est utilisee pour le back-office.
 */
export async function signInAdminAction(input: { password: string }): Promise<AdminLoginResult> {
  const parsed = adminLoginSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Mot de passe requis.' };
  }

  const clientKey = resolveClientKey(await headers());
  const retryDelaySeconds = getAdminLoginRetryDelaySeconds(clientKey);
  if (retryDelaySeconds > 0) {
    const minutes = Math.max(1, Math.ceil(retryDelaySeconds / 60));
    return {
      ok: false,
      error: `Trop de tentatives échouées. Réessayez dans ${minutes} minute${minutes > 1 ? 's' : ''}.`,
    };
  }

  if (!isAdminPasswordConfigured() || !verifyAdminPassword(parsed.data.password)) {
    recordFailedAdminLogin(clientKey);
    return { ok: false, error: 'Mot de passe incorrect.' };
  }

  clearAdminLoginAttempts(clientKey);

  let token: string;
  try {
    token = await createAdminSessionToken();
  } catch {
    return {
      ok: false,
      error: "Authentification indisponible : ADMIN_PASSWORD n'est pas configuré sur le serveur.",
    };
  }

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isStrictProductionRuntime(),
    sameSite: 'lax',
    path: '/',
    maxAge: ADMIN_SESSION_TTL_SECONDS,
  });

  return { ok: true };
}

export async function signOutAdminAction(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
  redirect('/admin/login');
}
