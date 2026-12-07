import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://techai.hisodevixstudio.com';

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: 'TeachAI × HisoDevixStudio — AI & Digital Skills Student Seminar',
  description: 'Register for the TeachAI × HisoDevixStudio student seminar on AI, digital skills, websites, domains and web hosting.',
  openGraph: { title: 'TeachAI × HisoDevixStudio Student Seminar', description: 'Unlock your digital future with AI & web hosting.', url: site, type: 'website' },
  alternates: { canonical: '/' },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en" className={inter.variable}><body className="font-sans antialiased">{children}</body></html>);
}
