'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { PRODUCT_SIZE_TIERS, type ProductSizeTier } from '@/shared/domain/packaging-matrix';
import {
  PACKAGING_MOTIF_CODES,
  type ItemPackagingSizeChoice,
  type PackagingMotifCode,
} from '@/shared/domain/packaging-motifs';
import type { CartItem, ProductDTO } from '@/shared/types/commerce';

const STORAGE_KEY = 'electrolux_cart_v2';
const LEGACY_STORAGE_KEYS = ['wedding_gift_cart_v2'] as const;
const MAX_QUANTITY_PER_ITEM = 50;

export interface LastOrderConfirmation {
  orderNumber: string;
  totalXaf: number;
  whatsappUrl: string;
}

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  estimatedSubtotalXaf: number;
  hasFragileItems: boolean;
  hydrated: boolean;
  isDrawerOpen: boolean;
  focusCheckoutOnOpen: boolean;
  lastAddedAt: number;
  lastOrderConfirmation: LastOrderConfirmation | null;
  addItem: (
    product: Pick<
      ProductDTO,
      'id' | 'slug' | 'name' | 'unitPriceXaf' | 'imagePath'
    > & { sizeTier?: ProductSizeTier; isFragile?: boolean; isWeddingGift?: boolean },
    quantity?: number
  ) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  updatePackaging: (
    productId: string,
    packagingSize: ItemPackagingSizeChoice,
    packagingMotifCode: PackagingMotifCode | null
  ) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  openDrawer: (options?: { focusCheckout?: boolean }) => void;
  closeDrawer: () => void;
  setLastOrderConfirmation: (confirmation: LastOrderConfirmation | null) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function normalizeSizeTier(raw: unknown): ProductSizeTier {
  if (typeof raw === 'string' && (PRODUCT_SIZE_TIERS as readonly string[]).includes(raw)) {
    return raw as ProductSizeTier;
  }
  return 'MEDIUM';
}

function normalizePackagingSize(raw: unknown): ItemPackagingSizeChoice {
  if (raw === 'SMALL' || raw === 'MEDIUM' || raw === 'LARGE') return raw;
  return 'NONE';
}

function normalizeMotifCode(raw: unknown): PackagingMotifCode | null {
  if (typeof raw === 'string' && (PACKAGING_MOTIF_CODES as readonly string[]).includes(raw)) {
    return raw as PackagingMotifCode;
  }
  return null;
}

function sanitizeItems(raw: unknown): CartItem[] {
  if (!Array.isArray(raw)) return [];
  const valid: CartItem[] = [];
  for (const entry of raw) {
    if (
      entry &&
      typeof entry === 'object' &&
      typeof (entry as CartItem).productId === 'string' &&
      typeof (entry as CartItem).slug === 'string' &&
      typeof (entry as CartItem).name === 'string' &&
      typeof (entry as CartItem).unitPriceXaf === 'number' &&
      Number.isSafeInteger((entry as CartItem).unitPriceXaf) &&
      typeof (entry as CartItem).quantity === 'number' &&
      (entry as CartItem).quantity >= 1
    ) {
      const item = entry as CartItem;
      const packagingSize = normalizePackagingSize(item.packagingSize);
      valid.push({
        productId: item.productId,
        slug: item.slug,
        name: item.name,
        unitPriceXaf: item.unitPriceXaf,
        sizeTier: normalizeSizeTier(item.sizeTier),
        isFragile: Boolean(item.isFragile),
        isWeddingGift: Boolean(item.isWeddingGift),
        imagePath: typeof item.imagePath === 'string' ? item.imagePath : null,
        quantity: Math.max(1, Math.floor(item.quantity)),
        packagingSize,
        packagingMotifCode:
          packagingSize === 'NONE' ? null : normalizeMotifCode(item.packagingMotifCode),
      });
    }
  }
  return valid;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [focusCheckoutOnOpen, setFocusCheckoutOnOpen] = useState(false);
  const [lastAddedAt, setLastAddedAt] = useState(0);
  const [lastOrderConfirmation, setLastOrderConfirmation] =
    useState<LastOrderConfirmation | null>(null);

  useEffect(() => {
    try {
      let saved = window.localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        for (const legacyKey of LEGACY_STORAGE_KEYS) {
          const legacySaved = window.localStorage.getItem(legacyKey);
          if (legacySaved) {
            saved = legacySaved;
            window.localStorage.removeItem(legacyKey);
            break;
          }
        }
      }
      if (saved) {
        setItems(sanitizeItems(JSON.parse(saved)));
      }
    } catch {
      // Ignore corrupt localStorage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items, hydrated]);

  const addItem = useCallback(
    (
      product: Pick<
        ProductDTO,
        'id' | 'slug' | 'name' | 'unitPriceXaf' | 'imagePath'
      > & { sizeTier?: ProductSizeTier; isFragile?: boolean; isWeddingGift?: boolean },
      quantity = 1
    ) => {
      if (quantity <= 0) return;
      const safeQty = Math.min(MAX_QUANTITY_PER_ITEM, Math.max(1, Math.floor(quantity)));
      const sizeTier = normalizeSizeTier(product.sizeTier);
      const isFragile = Boolean(product.isFragile);
      const isWeddingGift = Boolean(product.isWeddingGift);

      setLastOrderConfirmation(null);
      setLastAddedAt(Date.now());
      setItems((prev) => {
        const existing = prev.find((i) => i.productId === product.id);
        if (existing) {
          const nextQty = Math.min(MAX_QUANTITY_PER_ITEM, existing.quantity + safeQty);
          return prev.map((i) =>
            i.productId === product.id
              ? {
                  ...i,
                  name: product.name,
                  unitPriceXaf: product.unitPriceXaf,
                  sizeTier,
                  isFragile,
                  isWeddingGift,
                  imagePath: product.imagePath,
                  quantity: nextQty,
                }
              : i
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            unitPriceXaf: product.unitPriceXaf,
            sizeTier,
            isFragile,
            isWeddingGift,
            imagePath: product.imagePath,
            quantity: safeQty,
            packagingSize: 'NONE',
            packagingMotifCode: null,
          },
        ];
      });
    },
    []
  );

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    const safeQty = Math.min(MAX_QUANTITY_PER_ITEM, Math.floor(quantity));
    setItems((prev) => {
      if (safeQty <= 0) {
        return prev.filter((i) => i.productId !== productId);
      }
      return prev.map((i) => (i.productId === productId ? { ...i, quantity: safeQty } : i));
    });
  }, []);

  const updatePackaging = useCallback(
    (
      productId: string,
      packagingSize: ItemPackagingSizeChoice,
      packagingMotifCode: PackagingMotifCode | null
    ) => {
      setItems((prev) =>
        prev.map((i) =>
          i.productId === productId
            ? {
                ...i,
                packagingSize,
                packagingMotifCode: packagingSize === 'NONE' ? null : packagingMotifCode,
              }
            : i
        )
      );
    },
    []
  );

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const openDrawer = useCallback((options?: { focusCheckout?: boolean }) => {
    setFocusCheckoutOnOpen(Boolean(options?.focusCheckout));
    setIsDrawerOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    setIsDrawerOpen(false);
    setFocusCheckoutOnOpen(false);
  }, []);

  const value = useMemo<CartContextValue>(() => {
    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
    const estimatedSubtotalXaf = items.reduce(
      (sum, item) => sum + item.unitPriceXaf * item.quantity,
      0
    );
    const hasFragileItems = items.some((item) => item.isFragile);
    return {
      items,
      totalItems,
      estimatedSubtotalXaf,
      hasFragileItems,
      hydrated,
      isDrawerOpen,
      focusCheckoutOnOpen,
      lastAddedAt,
      lastOrderConfirmation,
      addItem,
      updateQuantity,
      updatePackaging,
      removeItem,
      clearCart,
      openDrawer,
      closeDrawer,
      setLastOrderConfirmation,
    };
  }, [
    items,
    hydrated,
    isDrawerOpen,
    focusCheckoutOnOpen,
    lastAddedAt,
    lastOrderConfirmation,
    addItem,
    updateQuantity,
    updatePackaging,
    removeItem,
    clearCart,
    openDrawer,
    closeDrawer,
  ]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function generateClientIdempotencyKey(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') {
    return c.randomUUID();
  }
  if (c && typeof c.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    c.getRandomValues(bytes);
    bytes[6] = (bytes[6]! & 0x0f) | 0x40;
    bytes[8] = (bytes[8]! & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  return `idemp_${Date.now()}_${Math.random().toString(36).slice(2)}_${Math.random().toString(36).slice(2)}`;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart doit être utilisé à l’intérieur de CartProvider.');
  }
  return ctx;
}
