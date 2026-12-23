import type { Metadata } from 'next';
import { HomeShowcase } from '@/components/HomeShowcase';

export const metadata: Metadata = {
  title: 'India Edition — 5,000+ Casts, 74,000+ Surnames, Gotra Explorer & 120 Q&As',
  description:
    'Built for Indian & NRI families: 5,000+ Casts & Jatis Explorer, 74,000+ Surnames Pattern Analyzer, My Cast, My Gotra, 27 Gotras, 120 Q&As, Gotra GK, Great People, My History, and 7-language kinship explorer.',
  openGraph: {
    title: 'ProudLineage India Edition — 7-Language Kinship & Family Vaults',
    description:
      'Know instantly whether someone is your Tau, Chacha, Tai, or Mausi across 7 regional scripts and preserve Nana & Dadi’s voice stories forever.',
    locale: 'en_IN',
  },
  alternates: { canonical: '/india' },
};

export default function IndiaEditionPage() {
  return <HomeShowcase initialEdition="india" />;
}
