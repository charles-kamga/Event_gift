import 'server-only';
import fs from 'node:fs/promises';
import path from 'node:path';
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type {
  InvoiceGenerationInput,
  InvoiceGeneratorPort,
} from '@/modules/invoicing/invoice-generator.port';
import { formatXAF } from '@/shared/domain/money-xaf';
import { PAYMENT_OPERATOR_LABELS } from '@/shared/domain/order-state';
import { PRODUCT_SIZE_TIER_LABELS } from '@/shared/domain/packaging-matrix';
import { ITEM_PACKAGING_SIZE_LABELS } from '@/shared/domain/packaging-motifs';

/**
 * Convertit une chaine UTF-8 en texte strictement compatible avec l'encodage WinAnsi
 * des polices StandardFonts de pdf-lib (Helvetica / HelveticaBold) afin de ne jamais
 * lever d'erreur "WinAnsi cannot encode".
 */
export function sanitizeForWinAnsi(input: string): string {
  const normalized = input
    .replace(/[\u00a0\u202f\u2007\u2009\u200a]/g, ' ')
    .replace(/œ/g, 'oe')
    .replace(/Œ/g, 'OE')
    .replace(/æ/g, 'ae')
    .replace(/Æ/g, 'AE')
    .replace(/[—–−]/g, '-')
    .replace(/[’‘‚]/g, "'")
    .replace(/[“”„]/g, '"')
    .replace(/…/g, '...')
    .replace(/•/g, '-')
    .replace(/€/g, 'EUR')
    .replace(/\r?\n/g, ' ');

  let safe = '';
  for (const ch of normalized) {
    const code = ch.charCodeAt(0);
    if ((code >= 32 && code <= 126) || (code >= 161 && code <= 255 && code !== 173)) {
      safe += ch;
    } else if (code === 9) {
      safe += ' ';
    }
  }
  return safe.replace(/\s{2,}/g, ' ').trim();
}

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const clean = sanitizeForWinAnsi(text);
  if (!clean) return [''];

  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
        let slice = '';
        for (const ch of word) {
          if (font.widthOfTextAtSize(slice + ch, fontSize) <= maxWidth) {
            slice += ch;
          } else {
            if (slice) lines.push(slice);
            slice = ch;
          }
        }
        current = slice;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

function formatDateFr(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return sanitizeForWinAnsi(isoString);
  }
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = date.getUTCFullYear();
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const min = String(date.getUTCMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min} UTC`;
}

let cachedBrandEmblemPng: Uint8Array | null | undefined;

async function loadBrandEmblemPng(): Promise<Uint8Array | null> {
  if (cachedBrandEmblemPng !== undefined) {
    return cachedBrandEmblemPng;
  }
  try {
    const logoFile = path.join(
      process.cwd(),
      'public',
      'brand',
      'event-gift-emblem-transparent.png'
    );
    const bytes = await fs.readFile(logoFile);
    cachedBrandEmblemPng = new Uint8Array(bytes);
    return cachedBrandEmblemPng;
  } catch {
    cachedBrandEmblemPng = null;
    return null;
  }
}

/**
 * Generateur de facture PDF en memoire avec pdf-lib (ADR-0004, RG-03, RG-04).
 * Charte Bleu Nuit Royal #01255F & Or Prestige #D2932D + embleme officiel.
 */
export class PdfLibInvoiceGenerator implements InvoiceGeneratorPort {
  public async generateInvoicePdf(data: InvoiceGenerationInput): Promise<Uint8Array> {
    const { order, invoice, storeSettings } = data;

    const pdfDoc = await PDFDocument.create();
    pdfDoc.setTitle(sanitizeForWinAnsi(`Facture ${invoice.invoiceNumber} - ${order.orderNumber}`));
    pdfDoc.setAuthor(sanitizeForWinAnsi(storeSettings.storeName));
    pdfDoc.setSubject(sanitizeForWinAnsi(`Facture acquittee ${invoice.invoiceNumber}`));
    pdfDoc.setCreator(sanitizeForWinAnsi(`${storeSettings.storeName} (pdf-lib)`));

    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const pageWidth = 595.28; // A4 portrait
    const pageHeight = 841.89;
    const marginX = 44;
    const contentWidth = pageWidth - marginX * 2;

    const brandNavy = rgb(1 / 255, 37 / 255, 95 / 255); // #01255F
    const brandGold = rgb(210 / 255, 147 / 255, 45 / 255); // #D2932D
    const ink = rgb(24 / 255, 24 / 255, 27 / 255);
    const muted = rgb(95 / 255, 99 / 255, 108 / 255);
    const borderGray = rgb(224 / 255, 224 / 255, 220 / 255);
    const white = rgb(1, 1, 1);
    const badgeGreenBg = rgb(226 / 255, 245 / 255, 236 / 255);
    const badgeGreenInk = rgb(12 / 255, 107 / 255, 68 / 255);

    let page: PDFPage = pdfDoc.addPage([pageWidth, pageHeight]);
    let y = pageHeight;

    const drawRightText = (
      targetPage: PDFPage,
      text: string,
      rightX: number,
      yPos: number,
      font: PDFFont,
      size: number,
      color = ink
    ) => {
      const safe = sanitizeForWinAnsi(text);
      const width = font.widthOfTextAtSize(safe, size);
      targetPage.drawText(safe, { x: rightX - width, y: yPos, font, size, color });
    };

    const ensureSpace = (neededHeight: number) => {
      if (y - neededHeight < 86) {
        page = pdfDoc.addPage([pageWidth, pageHeight]);
        y = pageHeight - 54;
      }
    };

    // --- 1. EN-TETE BOUTIQUE + EMBLEME OFFICIEL ---
    const headerHeight = 110;
    page.drawRectangle({
      x: 0,
      y: pageHeight - headerHeight,
      width: pageWidth,
      height: headerHeight,
      color: brandNavy,
    });
    page.drawRectangle({
      x: 0,
      y: pageHeight - headerHeight - 4,
      width: pageWidth,
      height: 4,
      color: brandGold,
    });

    let titleStartX = marginX;
    const emblemBytes = await loadBrandEmblemPng();
    if (emblemBytes) {
      try {
        const emblemImg = await pdfDoc.embedPng(emblemBytes);
        const logoBoxSize = 54;
        page.drawRectangle({
          x: marginX,
          y: pageHeight - 78,
          width: logoBoxSize,
          height: logoBoxSize,
          color: rgb(250 / 255, 248 / 255, 245 / 255),
          borderColor: brandGold,
          borderWidth: 1,
        });
        const scaled = emblemImg.scaleToFit(logoBoxSize - 8, logoBoxSize - 8);
        page.drawImage(emblemImg, {
          x: marginX + (logoBoxSize - scaled.width) / 2,
          y: pageHeight - 78 + (logoBoxSize - scaled.height) / 2,
          width: scaled.width,
          height: scaled.height,
        });
        titleStartX = marginX + logoBoxSize + 14;
      } catch {
        // Fallback texte seul si PNG indisponible
      }
    }

    const titleMaxWidth = 335 - (titleStartX - marginX);
    const storeTitleLines = wrapText(storeSettings.storeName, fontBold, 15, titleMaxWidth);
    let headerTextY = pageHeight - 34;
    for (const line of storeTitleLines.slice(0, 2)) {
      page.drawText(line, { x: titleStartX, y: headerTextY, font: fontBold, size: 15, color: white });
      headerTextY -= 18;
    }

    const cityAndPhone = sanitizeForWinAnsi(
      `${storeSettings.city}, Cameroun  |  WhatsApp : ${storeSettings.whatsappPhone}`
    );
    page.drawText(cityAndPhone, {
      x: titleStartX,
      y: pageHeight - 78,
      font: fontRegular,
      size: 9,
      color: rgb(222 / 255, 232 / 255, 248 / 255),
    });

    if (storeSettings.tagline) {
      const taglineLines = wrapText(storeSettings.tagline, fontRegular, 8, titleMaxWidth + 20);
      page.drawText(taglineLines[0] ?? '', {
        x: titleStartX,
        y: pageHeight - 93,
        font: fontRegular,
        size: 8,
        color: rgb(245 / 255, 219 / 255, 162 / 255),
      });
    }

    drawRightText(page, 'FACTURE OFFICIELLE', pageWidth - marginX, pageHeight - 36, fontBold, 14, white);
    drawRightText(
      page,
      `N° ${invoice.invoiceNumber}`,
      pageWidth - marginX,
      pageHeight - 55,
      fontBold,
      11,
      rgb(245 / 255, 219 / 255, 162 / 255)
    );

    const badgeText = 'PAYEE / ACQUITTEE';
    const badgeWidth = fontBold.widthOfTextAtSize(badgeText, 9) + 18;
    page.drawRectangle({
      x: pageWidth - marginX - badgeWidth,
      y: pageHeight - 88,
      width: badgeWidth,
      height: 20,
      color: badgeGreenBg,
    });
    page.drawText(badgeText, {
      x: pageWidth - marginX - badgeWidth + 9,
      y: pageHeight - 81,
      font: fontBold,
      size: 9,
      color: badgeGreenInk,
    });

    y = pageHeight - headerHeight - 26;

    // --- 2. METADONNEES COMMANDE & PAIEMENT ---
    const operatorLabel =
      data.depositDetails?.operatorLabel ??
      (order.latestPayment
        ? PAYMENT_OPERATOR_LABELS[order.latestPayment.operator]
        : 'Mobile Money');

    const metaBoxHeight = data.depositDetails ? 78 : 68;
    page.drawRectangle({
      x: marginX,
      y: y - metaBoxHeight,
      width: contentWidth,
      height: metaBoxHeight,
      color: rgb(250 / 255, 248 / 255, 245 / 255),
      borderColor: borderGray,
      borderWidth: 1,
    });

    const col1X = marginX + 12;
    const col2X = marginX + 180;
    const col3X = marginX + 350;

    page.drawText('NUMERO DE COMMANDE', { x: col1X, y: y - 18, font: fontBold, size: 7.5, color: muted });
    page.drawText(sanitizeForWinAnsi(order.orderNumber), {
      x: col1X,
      y: y - 32,
      font: fontBold,
      size: 10,
      color: ink,
    });
    page.drawText(`Facture : ${sanitizeForWinAnsi(invoice.invoiceNumber)}`, {
      x: col1X,
      y: y - 47,
      font: fontRegular,
      size: 8.5,
      color: muted,
    });

    page.drawText("DATE D'EMISSION", { x: col2X, y: y - 18, font: fontBold, size: 7.5, color: muted });
    page.drawText(formatDateFr(invoice.issuedAt), {
      x: col2X,
      y: y - 32,
      font: fontBold,
      size: 9.5,
      color: ink,
    });
    page.drawText('Statut : PAYEE / ACQUITTEE', {
      x: col2X,
      y: y - 47,
      font: fontBold,
      size: 8.5,
      color: badgeGreenInk,
    });

    page.drawText('REGLEMENT MOBILE MONEY', { x: col3X, y: y - 18, font: fontBold, size: 7.5, color: muted });
    page.drawText(sanitizeForWinAnsi(operatorLabel), {
      x: col3X,
      y: y - 32,
      font: fontBold,
      size: 10,
      color: ink,
    });
    if (data.depositDetails) {
      page.drawText(
        sanitizeForWinAnsi(`Recu sur : ${data.depositDetails.receivingPhone}`),
        {
          x: col3X,
          y: y - 47,
          font: fontRegular,
          size: 7.5,
          color: ink,
        }
      );
      page.drawText(
        sanitizeForWinAnsi(`Envoye par : ${data.depositDetails.sendingPhone}`),
        {
          x: col3X,
          y: y - 59,
          font: fontRegular,
          size: 7.5,
          color: ink,
        }
      );
    } else {
      const refToDisplay =
        order.latestPayment?.smsReference || order.latestPayment?.providerReference;
      if (refToDisplay) {
        const refText = wrapText(`Ref: ${refToDisplay}`, fontRegular, 7.5, 150);
        page.drawText(refText[0] ?? '', {
          x: col3X,
          y: y - 47,
          font: fontRegular,
          size: 7.5,
          color: muted,
        });
      }
    }

    y -= metaBoxHeight + 18;

    // --- 3. COORDONNEES CLIENT & LIVRAISON ---
    const halfWidth = (contentWidth - 16) / 2;
    const rightColX = marginX + halfWidth + 16;

    page.drawText('FACTURE A (CLIENT)', { x: marginX, y, font: fontBold, size: 8.5, color: brandNavy });
    page.drawText('LIVRAISON & DESTINATAIRE', {
      x: rightColX,
      y,
      font: fontBold,
      size: 8.5,
      color: brandNavy,
    });
    y -= 14;

    let leftY = y;
    for (const line of wrapText(order.customerName, fontBold, 10, halfWidth)) {
      page.drawText(line, { x: marginX, y: leftY, font: fontBold, size: 10, color: ink });
      leftY -= 13;
    }
    if (order.customerPhone) {
      page.drawText(sanitizeForWinAnsi(`Tel : ${order.customerPhone}`), {
        x: marginX,
        y: leftY,
        font: fontRegular,
        size: 9,
        color: ink,
      });
      leftY -= 13;
    }
    if (order.customerEmail) {
      for (const line of wrapText(`E-mail : ${order.customerEmail}`, fontRegular, 9, halfWidth)) {
        page.drawText(line, { x: marginX, y: leftY, font: fontRegular, size: 9, color: muted });
        leftY -= 12;
      }
    }

    let rightY = y;
    const recipientDisplay = order.recipientName
      ? `Destinataire : ${order.recipientName}`
      : `Destinataire : ${order.customerName}`;
    for (const line of wrapText(recipientDisplay, fontBold, 9.5, halfWidth)) {
      page.drawText(line, { x: rightColX, y: rightY, font: fontBold, size: 9.5, color: ink });
      rightY -= 13;
    }
    for (const line of wrapText(`Zone : ${order.deliveryZoneNameSnapshot}`, fontRegular, 9, halfWidth)) {
      page.drawText(line, { x: rightColX, y: rightY, font: fontRegular, size: 9, color: ink });
      rightY -= 12;
    }
    for (const line of wrapText(`Adresse : ${order.deliveryAddress}`, fontRegular, 9, halfWidth)) {
      page.drawText(line, { x: rightColX, y: rightY, font: fontRegular, size: 9, color: muted });
      rightY -= 12;
    }

    y = Math.min(leftY, rightY) - 14;

    // --- 4. TABLEAU DES ARTICLES & SERVICES ---
    const descX = marginX + 8;
    const qtyRightX = marginX + 315;
    const unitRightX = marginX + 412;
    const totalRightX = pageWidth - marginX - 8;

    const drawTableHeader = () => {
      page.drawRectangle({
        x: marginX,
        y: y - 24,
        width: contentWidth,
        height: 24,
        color: brandNavy,
      });
      page.drawText('DESIGNATION', { x: descX, y: y - 16, font: fontBold, size: 8.5, color: white });
      drawRightText(page, 'QTE', qtyRightX, y - 16, fontBold, 8.5, white);
      drawRightText(page, 'PRIX UNIT.', unitRightX, y - 16, fontBold, 8.5, white);
      drawRightText(page, 'TOTAL', totalRightX, y - 16, fontBold, 8.5, white);
      y -= 24;
    };

    drawTableHeader();

    let rowIndex = 0;
    for (const item of order.items) {
      const tierLabel = PRODUCT_SIZE_TIER_LABELS[item.sizeTierSnapshot] ?? 'Format moyen';
      const itemTitle = `${item.productNameSnapshot} (${tierLabel}${item.isFragileSnapshot ? ', Fragile' : ''})`;
      const nameLines = wrapText(itemTitle, fontRegular, 9, 265);
      const rowHeight = Math.max(26, nameLines.length * 13 + 12);
      ensureSpace(rowHeight + 10);

      if (rowIndex % 2 === 1) {
        page.drawRectangle({
          x: marginX,
          y: y - rowHeight,
          width: contentWidth,
          height: rowHeight,
          color: rgb(250 / 255, 248 / 255, 245 / 255),
        });
      }

      let lineY = y - 16;
      for (const line of nameLines) {
        page.drawText(line, { x: descX, y: lineY, font: fontRegular, size: 9, color: ink });
        lineY -= 13;
      }

      drawRightText(page, String(item.quantity), qtyRightX, y - 16, fontRegular, 9, ink);
      drawRightText(page, formatXAF(item.unitPriceXaf), unitRightX, y - 16, fontRegular, 9, ink);
      drawRightText(page, formatXAF(item.lineTotalXaf), totalRightX, y - 16, fontBold, 9, ink);

      page.drawLine({
        start: { x: marginX, y: y - rowHeight },
        end: { x: pageWidth - marginX, y: y - rowHeight },
        thickness: 0.6,
        color: borderGray,
      });

      y -= rowHeight;
      rowIndex += 1;

      // Sous-ligne d'emballage propre a ce produit (taille + motif + montant convenu)
      if (item.packagingSizeSnapshot !== 'NONE' || item.packagingFeeXaf > 0) {
        const sizeLbl =
          ITEM_PACKAGING_SIZE_LABELS[item.packagingSizeSnapshot] ?? 'Emballage sur mesure';
        const motifPart = item.packagingMotifSnapshot
          ? ` - Motif : ${item.packagingMotifSnapshot}`
          : '';
        const pkgLabel = `Emballage (${item.productNameSnapshot}) : ${sizeLbl}${motifPart}`;
        const pkgLines = wrapText(pkgLabel, fontRegular, 8.5, 285);
        const pkgRowHeight = Math.max(22, pkgLines.length * 12 + 10);
        ensureSpace(pkgRowHeight + 10);

        page.drawRectangle({
          x: marginX,
          y: y - pkgRowHeight,
          width: contentWidth,
          height: pkgRowHeight,
          color: rgb(253 / 255, 247 / 255, 236 / 255),
        });

        let pkgLineY = y - 14;
        for (const line of pkgLines) {
          page.drawText(line, { x: descX + 8, y: pkgLineY, font: fontRegular, size: 8.5, color: ink });
          pkgLineY -= 12;
        }
        drawRightText(page, '1', qtyRightX, y - 14, fontRegular, 8.5, muted);
        drawRightText(page, formatXAF(item.packagingFeeXaf), unitRightX, y - 14, fontRegular, 8.5, ink);
        drawRightText(page, formatXAF(item.packagingFeeXaf), totalRightX, y - 14, fontBold, 8.5, ink);

        page.drawLine({
          start: { x: marginX, y: y - pkgRowHeight },
          end: { x: pageWidth - marginX, y: y - pkgRowHeight },
          thickness: 0.6,
          color: borderGray,
        });

        y -= pkgRowHeight;
      }
    }

    // --- 5. SERVICES SECONDAIRES GLOBAUX (SI PRESENT) ---
    const hasPerItemPackaging = order.items.some(
      (it) => it.packagingSizeSnapshot !== 'NONE' || it.packagingFeeXaf > 0
    );
    if (!hasPerItemPackaging && order.packagingFeeXaf > 0) {
      const packagingTitle = `Service d'emballage cadeau : ${order.packagingNameSnapshot}`;
      const packagingLines = wrapText(packagingTitle, fontBold, 9, 345);
      const giftMsgLines = order.giftMessage
        ? wrapText(`Carte message : "${order.giftMessage}"`, fontRegular, 8.5, 345)
        : [];
      const packagingRowHeight =
        Math.max(28, (packagingLines.length + giftMsgLines.length) * 12 + 14);
      ensureSpace(packagingRowHeight + 10);

      page.drawRectangle({
        x: marginX,
        y: y - packagingRowHeight,
        width: contentWidth,
        height: packagingRowHeight,
        color: rgb(253 / 255, 247 / 255, 236 / 255),
      });

      let packY = y - 15;
      for (const line of packagingLines) {
        page.drawText(line, { x: descX, y: packY, font: fontBold, size: 9, color: ink });
        packY -= 12;
      }
      for (const line of giftMsgLines) {
        page.drawText(line, { x: descX, y: packY, font: fontRegular, size: 8.5, color: muted });
        packY -= 12;
      }

      drawRightText(page, '1', qtyRightX, y - 15, fontRegular, 9, ink);
      drawRightText(page, formatXAF(order.packagingFeeXaf), unitRightX, y - 15, fontRegular, 9, ink);
      drawRightText(page, formatXAF(order.packagingFeeXaf), totalRightX, y - 15, fontBold, 9, ink);
      page.drawLine({
        start: { x: marginX, y: y - packagingRowHeight },
        end: { x: pageWidth - marginX, y: y - packagingRowHeight },
        thickness: 0.6,
        color: borderGray,
      });
      y -= packagingRowHeight;
    }

    if (order.deliveryFeeXaf > 0) {
      const deliveryTitle = `Service de livraison : ${order.deliveryZoneNameSnapshot}`;
      const deliveryLines = wrapText(deliveryTitle, fontBold, 9, 345);
      const deliveryAddrLines = wrapText(`Point de livraison : ${order.deliveryAddress}`, fontRegular, 8.5, 345);
      const deliveryRowHeight =
        Math.max(28, (deliveryLines.length + deliveryAddrLines.length) * 12 + 14);
      ensureSpace(deliveryRowHeight + 10);

      page.drawRectangle({
        x: marginX,
        y: y - deliveryRowHeight,
        width: contentWidth,
        height: deliveryRowHeight,
        color: rgb(245 / 255, 248 / 255, 253 / 255),
      });

      let delY = y - 15;
      for (const line of deliveryLines) {
        page.drawText(line, { x: descX, y: delY, font: fontBold, size: 9, color: ink });
        delY -= 12;
      }
      for (const line of deliveryAddrLines) {
        page.drawText(line, { x: descX, y: delY, font: fontRegular, size: 8.5, color: muted });
        delY -= 12;
      }

      drawRightText(page, '1', qtyRightX, y - 15, fontRegular, 9, ink);
      drawRightText(page, formatXAF(order.deliveryFeeXaf), unitRightX, y - 15, fontRegular, 9, ink);
      drawRightText(page, formatXAF(order.deliveryFeeXaf), totalRightX, y - 15, fontBold, 9, ink);
      page.drawLine({
        start: { x: marginX, y: y - deliveryRowHeight },
        end: { x: pageWidth - marginX, y: y - deliveryRowHeight },
        thickness: 0.8,
        color: borderGray,
      });
      y -= deliveryRowHeight;
    }
    y -= 18;

    // --- 6. RECAPITULATIF DES TOTAUX ---
    ensureSpace(120);
    const summaryWidth = 245;
    const summaryX = pageWidth - marginX - summaryWidth;
    const summaryBoxHeight = 104;

    page.drawRectangle({
      x: summaryX,
      y: y - summaryBoxHeight,
      width: summaryWidth,
      height: summaryBoxHeight,
      color: rgb(250 / 255, 248 / 255, 245 / 255),
      borderColor: borderGray,
      borderWidth: 1,
    });

    let sumY = y - 18;
    const drawSummaryRow = (label: string, value: string, bold = false) => {
      const f = bold ? fontBold : fontRegular;
      const size = bold ? 11 : 9;
      page.drawText(sanitizeForWinAnsi(label), {
        x: summaryX + 12,
        y: sumY,
        font: f,
        size,
        color: bold ? brandNavy : ink,
      });
      drawRightText(page, value, pageWidth - marginX - 12, sumY, f, size, bold ? brandNavy : ink);
      sumY -= bold ? 18 : 16;
    };

    drawSummaryRow('Sous-total articles', formatXAF(order.subtotalXaf));
    drawSummaryRow('Emballage sur mesure', formatXAF(order.packagingFeeXaf));
    drawSummaryRow('Livraison / Expedition', formatXAF(order.deliveryFeeXaf));

    page.drawLine({
      start: { x: summaryX + 10, y: sumY + 8 },
      end: { x: pageWidth - marginX - 10, y: sumY + 8 },
      thickness: 1,
      color: brandGold,
    });
    sumY -= 4;
    drawSummaryRow('TOTAL GENERAL', formatXAF(order.totalXaf), true);

    const paymentNoteLines = wrapText(
      `Facture acquittee par ${operatorLabel} (statut : PAYEE / ACQUITTEE).`,
      fontRegular,
      8.5,
      contentWidth - summaryWidth - 20
    );
    let noteY = y - 18;
    page.drawText('MENTION DE REGLEMENT', {
      x: marginX,
      y: noteY,
      font: fontBold,
      size: 8,
      color: brandNavy,
    });
    noteY -= 14;
    for (const line of paymentNoteLines) {
      page.drawText(line, { x: marginX, y: noteY, font: fontRegular, size: 8.5, color: muted });
      noteY -= 12;
    }

    // --- 7. PIED DE PAGE BOUTIQUE ---
    const footerY = 50;
    page.drawLine({
      start: { x: marginX, y: footerY + 18 },
      end: { x: pageWidth - marginX, y: footerY + 18 },
      thickness: 0.7,
      color: borderGray,
    });

    const footerNote =
      storeSettings.invoiceFooterNote ||
      `${storeSettings.storeName} - ${storeSettings.city} - WhatsApp : ${storeSettings.whatsappPhone}`;
    const footerLines = wrapText(footerNote, fontRegular, 8, contentWidth);
    let fy = footerY + 5;
    for (const line of footerLines.slice(0, 2)) {
      page.drawText(line, { x: marginX, y: fy, font: fontRegular, size: 8, color: muted });
      fy -= 11;
    }

    return pdfDoc.save();
  }
}
