import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Inter, JetBrains_Mono } from 'next/font/google';
import { getCachedStoreSettings } from '@/modules/catalog/catalog.service';
import { CartProvider } from '@/shared/cart/cart-context';
import { getAppBaseUrl } from '@/shared/supabase/config';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-cormorant',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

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
    <html lang="fr" suppressHydrationWarning className={`${inter.variable} ${cormorant.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-surface text-ink antialiased leading-normal">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
