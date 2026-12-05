import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Administration Event Gift',
  description: 'Console de gestion de la boutique Event Gift (Yaoundé).',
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
