import { StorefrontFooter } from '@/components/storefront/StorefrontFooter';
import { StorefrontHeader } from '@/components/storefront/StorefrontHeader';
import { getCachedStoreSettings } from '@/modules/catalog/catalog.service';

export default async function StorefrontLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getCachedStoreSettings();

  return (
    <div className="flex min-h-screen flex-col">
      <StorefrontHeader
        storeName={settings.storeName}
        whatsappPhone={settings.whatsappPhone}
        logoPath={settings.logoPath}
      />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <StorefrontFooter settings={settings} />
    </div>
  );
}
