import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Administration ELECTROLUX',
  description: 'Console de gestion de la boutique ELECTROLUX (Yaoundé).',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
