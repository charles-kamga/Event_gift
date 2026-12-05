'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Link2, MessageCircle, Share2 } from 'lucide-react';
import { formatXAF } from '@/shared/domain/money-xaf';
import {
  buildProductWhatsAppMessage,
  buildWhatsAppShareUrl,
} from '@/shared/whatsapp/links';

export interface ShareButtonsProps {
  storeName: string;
  whatsappPhone: string;
  productName: string;
  unitPriceXaf: number;
  productUrl: string;
}

export function ShareButtons({
  storeName,
  whatsappPhone,
  productName,
  unitPriceXaf,
  productUrl,
}: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopyLink = async () => {
    const urlToCopy =
      typeof window !== 'undefined' && window.location.href
        ? window.location.href
        : productUrl;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(urlToCopy);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = urlToCopy;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      timerRef.current = setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard bloqué : aucune erreur fatale
    }
  };

  const shareWithFriendMessage = [
    `Regarde cet article sur ${storeName} :`,
    `${productName} — ${formatXAF(unitPriceXaf)}`,
    productUrl,
  ].join('\n');

  const askSellerMessage = buildProductWhatsAppMessage({
    productName,
    unitPriceXaf,
    productUrl,
  });

  const shareWhatsAppUrl = buildWhatsAppShareUrl(shareWithFriendMessage);
  const askSellerWhatsAppUrl = buildWhatsAppShareUrl(
    askSellerMessage,
    whatsappPhone
  );

  return (
    <div className="space-y-2.5 rounded-2xl border border-border bg-surface p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
        Partager ou demander conseil
      </p>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-border bg-white px-3.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-night"
        >
          {copied ? (
            <>
              <Check
                className="h-4 w-4 text-success"
                aria-hidden="true"
              />
              <span className="text-success">Lien copié !</span>
            </>
          ) : (
            <>
              <Link2 className="h-4 w-4" aria-hidden="true" />
              <span>Copier le lien</span>
            </>
          )}
        </button>

        <a
          href={shareWhatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-brand-night/20 bg-brand-night/5 px-3.5 text-sm font-semibold text-brand-night transition-colors hover:bg-brand-night/10"
        >
          <Share2 className="h-4 w-4" aria-hidden="true" />
          <span>Partager sur WhatsApp</span>
        </a>
      </div>

      <a
        href={askSellerWhatsAppUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-brand-night/25 bg-white px-4 text-sm font-semibold text-brand-night transition-colors hover:bg-brand-night/5"
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        <span>Poser une question à l’équipe Event Gift sur WhatsApp</span>
      </a>
    </div>
  );
}
