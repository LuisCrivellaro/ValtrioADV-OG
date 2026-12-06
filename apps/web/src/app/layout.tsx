import type { Metadata, Viewport } from 'next';
import '@valtrio/ui/globals.css';

export const metadata: Metadata = {
  title: { default: 'Valtrio ADV', template: '%s · Valtrio ADV' },
  description: 'Operação jurídica do primeiro contato ao acompanhamento do processo.',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: '#020f37',
  colorScheme: 'dark',
};

export default function LayoutRaiz({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">{children}</body>
    </html>
  );
}
