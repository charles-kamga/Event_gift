import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { getCachedStoreSettings } from '@/modules/catalog/catalog.service';
import { CartProvider } from '@/shared/cart/cart-context';
import { getAppBaseUrl } from '@/shared/supabase/config';
import './globals.css';

const plusJakarta = localFont({
  src: './fonts/plus-jakarta-sans-latin.woff2',
  weight: '400 700',
  style: 'normal',
  variable: '--font-sans',
  display: 'swap',
});

const cormorant = localFont({
  src: [
    {
      path: './fonts/cormorant-garamond-latin.woff2',
      weight: '500 700',
      style: 'normal',
    },
    {
      path: './fonts/cormorant-garamond-italic-latin.woff2',
      weight: '500 700',
      style: 'italic',
    },
  ],
  variable: '--font-cormorant',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#01255F',
};

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedStoreSettings();
  const baseUrl = getAppBaseUrl();

  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: settings.storeName,
      template: `%s | ${settings.storeName}`,
    },
    description: settings.tagline,
    icons: {
      icon: '/brand/event-gift-favicon-transparent.png',
      shortcut: '/brand/event-gift-favicon-transparent.png',
      apple: '/brand/event-gift-favicon-transparent.png',
    },
    openGraph: {
      type: 'website',
      locale: 'fr_CM',
      siteName: settings.storeName,
      title: settings.storeName,
      description: settings.tagline,
      images: [
        {
          url: settings.logoPath || '/brand/event-gift-logo-transparent.png',
          alt: settings.storeName,
        },
      ],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${cormorant.variable}`}
    >
      <body className="min-h-dvh bg-surface font-ui text-ink antialiased">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
