import { CartDrawer } from '@/components/storefront/CartDrawer';
import { MobileCartBar } from '@/components/storefront/MobileCartBar';
import { SiteFooter } from '@/components/storefront/SiteFooter';
import { SiteHeader } from '@/components/storefront/SiteHeader';
import { getCachedStoreSettings } from '@/modules/catalog/catalog.service';

export default async function StorefrontLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getCachedStoreSettings();

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader
        storeName={settings.storeName}
        whatsappPhone={settings.whatsappPhone}
        logoPath={settings.logoPath}
      />
      <main className="flex-1">{children}</main>
      <SiteFooter settings={settings} />
      <MobileCartBar />
      <CartDrawer />
    </div>
  );
}
