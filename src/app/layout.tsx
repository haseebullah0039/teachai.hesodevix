import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://techai.hesodevixstudio.com';

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: 'TeachAI × HesoDevixStudio — AI & Digital Skills Student Seminar',
  description: 'Create your student account for the TeachAI × HesoDevixStudio student seminar on AI, digital skills, websites, domains and web hosting.',
  openGraph: { title: 'TeachAI × HesoDevixStudio Student Seminar', description: 'Unlock your digital future with AI & web hosting.', url: site, type: 'website' },
  alternates: { canonical: '/' },
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'TeachAI', statusBarStyle: 'black-translucent' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#0b1020' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en" className={inter.variable}><body className="font-sans antialiased">{children}</body></html>);
}
