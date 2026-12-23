import type { Metadata } from 'next';
import { calculatePublicLineageChain } from '@proudlineage/kinship-engine';
import { KinshipDirectoryFilter } from '@/components/KinshipDirectoryFilter';
import { KINSHIP_GUIDES } from '@/lib/kinshipGuides';
import { Compass } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Indian Family Relationship Names & Regional Kinship Guide',
  description:
    'Complete 27-guide dictionary for Hindi, Marathi, Gujarati, Tamil, Punjabi, and Bihari relationship names: Tau vs Chacha, Bhatija vs Bhanja, Devar vs Jeth, Bahu vs Damad.',
  alternates: { canonical: '/kinship' },
};

export default function KinshipDirectoryPage() {
  const prepared = KINSHIP_GUIDES.map((g) => {
    const res = calculatePublicLineageChain(g.steps, 'hi-IN-north');
    return {
      slug: g.slug,
      category: g.category,
      title: g.title,
      h1: g.h1,
      culturalNote: g.culturalNote,
      primaryLatin: res.primary.titleLatin,
      primaryNative: res.primary.titleNative,
    };
  });

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 space-y-8">
      <div className="space-y-3 border-b border-stone-200 pb-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-950 text-xs font-bold">
          <Compass className="w-3.5 h-3.5 text-amber-700" /> Indian &amp; NRI Kinship Dictionary
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight">
          Regional Indian Family Relationship Guides ({KINSHIP_GUIDES.length})
        </h1>
        <p className="text-sm text-stone-600 max-w-2xl">
          Compare exact family relationship terms across Hindi, Bihari, Marathi, Gujarati, Tamil, Punjabi, and Indian English — or test custom 5-step chains inside our interactive calculator.
        </p>
      </div>

      <KinshipDirectoryFilter guides={prepared} />
    </div>
  );
}
