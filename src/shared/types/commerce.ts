import type { OrderStatus, PaymentOperator, PaymentStatus } from '@/shared/domain/order-state';
import type { PackagingQuality, ProductSizeTier } from '@/shared/domain/packaging-matrix';
import type {
  ItemPackagingSizeChoice,
  PackagingMotifCode,
} from '@/shared/domain/packaging-motifs';

export interface StoreSettingsDTO {
  id: number;
  storeName: string;
  tagline: string;
  whatsappPhone: string;
  orangeMoneyPhone: string;
  orangeMoneyName: string;
  mtnMomoPhone: string;
  mtnMomoName: string;
  logoPath: string | null;
  city: string;
  invoiceFooterNote: string;
  updatedAt: string;
}

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  description: string;
  displayOrder: number;
  isActive: boolean;
}

export interface ProductDTO {
  id: string;
  categoryId: string;
  categoryName?: string;
  categorySlug?: string;
  name: string;
  slug: string;
  description: string;
  unitPriceXaf: number;
  sizeTier: ProductSizeTier;
  isFragile: boolean;
  imagePath: string | null;
  isWeddingGift: boolean;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PackagingOptionDTO {
  id: string;
  code: string;
  name: string;
  description: string;
  priceXaf: number;
  priceSmallXaf: number;
  priceMediumXaf: number;
  priceLargeXaf: number;
  supportsGiftMessage: boolean;
  displayOrder: number;
  isActive: boolean;
}

export interface DeliveryZoneDTO {
  id: string;
  code: string;
  city: string;
  zoneName: string;
  neighborhoodsHint: string;
  feeXaf: number;
  isPickup: boolean;
  isIntercity: boolean;
  displayOrder: number;
  isActive: boolean;
}

export interface OrderItemDTO {
  id: string;
  orderId: string;
  productId: string;
  productNameSnapshot: string;
  sizeTierSnapshot: ProductSizeTier;
  isFragileSnapshot: boolean;
  packagingSizeSnapshot: ItemPackagingSizeChoice;
  packagingMotifSnapshot: string | null;
  packagingFeeXaf: number;
  unitPriceXaf: number;
  quantity: number;
  lineTotalXaf: number;
}

export interface PaymentSummaryDTO {
  id: string;
  orderId: string;
  operator: PaymentOperator;
  provider: string;
  providerReference: string;
  amountXaf: number;
  status: PaymentStatus;
  payerPhone: string;
  smsReference: string | null;
  hasReceiptImage: boolean;
  confirmedAt: string | null;
  verifiedByOwnerAt: string | null;
  createdAt: string;
}

export interface InvoiceDTO {
  id: string;
  orderId: string;
  invoiceNumber: string;
  issuedAt: string;
}

/**
 * DTO public securise pour la page de suivi /suivi/[token].
 * Ne contient JAMAIS trackingTokenHash, receiptImagePath interne ni cles privees.
 */
export interface PublicOrderDTO {
  orderNumber: string;
  customerName: string;
  customerPhone: string | null;
  customerEmail: string | null;
  recipientName: string | null;
  packagingOptionId: string | null;
  packagingQualitySnapshot: PackagingQuality;
  packagingNameSnapshot: string;
  packagingFeeXaf: number;
  giftMessage: string | null;
  deliveryZoneId: string;
  deliveryZoneNameSnapshot: string;
  deliveryAddress: string;
  deliveryFeeXaf: number;
  hasFragileItems: boolean;
  subtotalXaf: number;
  totalXaf: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  items: OrderItemDTO[];
  latestPayment: PaymentSummaryDTO | null;
  invoice: InvoiceDTO | null;
}

/** DTO back-office administrateur (ne contient jamais trackingTokenHash) */
export interface AdminOrderDTO extends PublicOrderDTO {
  id: string;
  stockReleased: boolean;
}

/** Resume public minimal renvoye au client lors du checkout (sans trackingToken) */
export interface CheckoutOrderSummaryDTO {
  orderNumber: string;
  subtotalXaf: number;
  totalXaf: number;
  status: OrderStatus;
  createdAt: string;
  items: OrderItemDTO[];
}

/** Metadonnees d'une session administrative active (sans tokenHash ni secret) */
export interface AdminSessionInfoDTO {
  id: string;
  label: string;
  userAgent: string | null;
  ipHint: string | null;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  isCurrent?: boolean;
}

/** Element du panier client (prix indicatif, toujours recalcule cote serveur a la commande) */
export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  unitPriceXaf: number;
  sizeTier: ProductSizeTier;
  isFragile: boolean;
  isWeddingGift: boolean;
  imagePath: string | null;
  quantity: number;
  packagingSize?: ItemPackagingSizeChoice;
  packagingMotifCode?: PackagingMotifCode | null;
}
