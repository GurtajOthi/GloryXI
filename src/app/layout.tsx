import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource-variable/inter/index.css';
import '@/styles/globals.css';
import { brand } from '@/lib/brand';
export const metadata: Metadata = {
  ...brand.metadata,
  icons: { icon: brand.logo.mark },
  openGraph: brand.social,
  twitter: { card: 'summary', ...brand.social },
};
const tokens = Object.fromEntries(
  Object.entries(brand.colors).map(([key, value]) => ['--' + key, value]),
) as CSSProperties;
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" style={tokens}>
      <body>{children}</body>
    </html>
  );
}
import '@/styles/squad.css';
