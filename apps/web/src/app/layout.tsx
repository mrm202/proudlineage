import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthHeaderControl } from '@/components/AuthHeaderControl';
import { GlobalSearchBar } from '@/components/GlobalSearchBar';
import { HeaderEditionNav } from '@/components/HeaderEditionNav';
import { TreePine } from 'lucide-react';
import './globals.css';

const appBaseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(appBaseUrl),
  title: {
    default: 'ProudLineage — Living Family Trees, Oral History & Heritage Vaults',
    template: '%s | ProudLineage',
  },
  description:
    'Build private multi-generational family trees, visualize 5-generation fan charts, preserve elder voice stories, and print heirloom QR keepsake books.',
  keywords: [
    'family tree builder',
    'private genealogy platform',
    'family oral history voice book',
    'multi-generational heritage vault',
    'GEDCOM 7.0 family graph',
    'fan chart family tree',
  ],
  openGraph: {
    title: 'ProudLineage — Living Family Trees, Oral History & Heritage Vaults',
    description:
      'Private multi-generational family trees, interactive fan charts, zero-login elder voice stories, and QR-linked Keepsake Books.',
    type: 'website',
    locale: 'en_US',
    siteName: 'ProudLineage',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ProudLineage — Living Family Trees & Oral History Vaults',
    description:
      'Map generations together, record grandparents’ voice stories with one tap, and preserve your family’s living history forever.',
  },
  alternates: { canonical: '/' },
};

const SITE_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'ProudLineage',
  url: appBaseUrl,
  potentialAction: {
    '@type': 'SearchAction',
    target: `${appBaseUrl}/search?q={search_term_string}`,
    'query-input': 'required name=search_term_string',
  },
};

const APP_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'ProudLineage',
  applicationCategory: 'LifestyleApplication',
  operatingSystem: 'Web, iOS, Android',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col selection:bg-emerald-800 selection:text-white">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_JSON_LD) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(APP_JSON_LD) }} />
        <header className="sticky top-0 z-40 border-b border-stone-200/70 bg-[#fdfbf7]/85 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-2.5 group shrink-0">
              <span className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-800 to-teal-700 text-amber-100 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                <TreePine className="w-5 h-5" />
              </span>
              <div className="flex flex-col leading-none">
                <span className="font-bold tracking-tight text-stone-900 text-base">
                  ProudLineage
                </span>
                <span className="text-[11px] font-medium text-emerald-800/80">
                  Living Heritage &amp; Roots
                </span>
              </div>
            </Link>

            <GlobalSearchBar className="hidden md:flex flex-1 max-w-sm" />

            <nav className="flex items-center gap-4 text-[13px] font-semibold text-stone-600 shrink-0">
              <HeaderEditionNav />
              <AuthHeaderControl />
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-stone-200/70 bg-white/70 mt-20">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-600">
            <p className="flex items-center gap-2">
              <span className="font-bold text-emerald-900">ProudLineage</span>
              <span>•</span>
              <span>Private by default. Built for multi-generational families worldwide. Export anytime.</span>
            </p>
            <div className="flex flex-wrap items-center gap-5 font-medium">
              <Link href="/" className="hover:text-emerald-900">
                Global Platform
              </Link>
              <Link href="/india" className="hover:text-emerald-900">
                India Edition
              </Link>
              <Link href="/kinship" className="hover:text-emerald-900">
                Kinship Dictionary
              </Link>
              <Link href="/search" className="hover:text-emerald-900">
                Directory
              </Link>
              <Link href="/privacy" className="hover:text-emerald-900">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-emerald-900">
                Terms
              </Link>
              <Link href="/refunds" className="hover:text-emerald-900">
                Refunds
              </Link>
              <Link href="/takedown" className="hover:text-emerald-900">
                Redaction SLA
              </Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
