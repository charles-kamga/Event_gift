import type { Metadata, Viewport } from 'next';
import { getCachedStoreSettings } from '@/modules/catalog/catalog.service';
import { CartProvider } from '@/shared/cart/cart-context';
import { getAppBaseUrl } from '@/shared/supabase/config';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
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
    <html lang="fr" suppressHydrationWarning>
      <body className="min-h-screen bg-[#FAF8F5] text-zinc-900 antialiased selection:bg-[#01255F] selection:text-white">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
