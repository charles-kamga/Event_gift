import 'server-only';
import type { InvoiceDTO, PublicOrderDTO, StoreSettingsDTO } from '@/shared/types/commerce';

export interface InvoiceGenerationInput {
  order: PublicOrderDTO;
  invoice: InvoiceDTO;
  storeSettings: StoreSettingsDTO;
}

/**
 * Port Hexagonal de generation a la volee des factures PDF en memoire (RG-03, RG-04).
 */
export interface InvoiceGeneratorPort {
  generateInvoicePdf(data: InvoiceGenerationInput): Promise<Uint8Array>;
}
