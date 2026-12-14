import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Shell } from '@/components/shell';

export const metadata: Metadata = {
  title: 'Metas 2027',
  description: 'Gestão pessoal de objetivos, finanças, hábitos e projetos.',
  applicationName: 'Metas 2027',
  appleWebApp: { capable: true, title: 'Metas 2027', statusBarStyle: 'black-translucent' },
  icons: { apple: '/apple-touch-icon.png' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#161618',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-PT">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
