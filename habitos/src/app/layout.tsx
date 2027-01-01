import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/raleway/wght.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Hábitos',
  description: 'Registo de hábitos diários.',
  applicationName: 'Hábitos',
  appleWebApp: { capable: true, title: 'Hábitos', statusBarStyle: 'black-translucent' },
  icons: { icon: '/icon-192.png', apple: '/apple-touch-icon.png' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#1a1a1a',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-PT">
      <body>{children}</body>
    </html>
  );
}
