import type { Metadata } from 'next';
import Link from 'next/link';
import { calculatePublicLineageChain } from '@proudlineage/kinship-engine';
import { KinshipCalculator } from '@/components/KinshipCalculator';
import {
  KINSHIP_GUIDES,
  KINSHIP_GUIDE_BY_SLUG,
  REGIONAL_PACK_LABELS,
} from '@/lib/kinshipGuides';
import { ArrowLeft, ArrowRight, CheckCircle2, Compass } from 'lucide-react';

export function generateStaticParams() {
  return KINSHIP_GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const entry = KINSHIP_GUIDE_BY_SLUG.get(slug) ?? KINSHIP_GUIDES[0];
  return {
    title: entry.title,
    description: entry.metaDescription,
    alternates: { canonical: `/kinship/${entry.slug}` },
    openGraph: {
      title: entry.h1,
      description: entry.metaDescription,
      type: 'article',
      url: `/kinship/${entry.slug}`,
    },
    twitter: {
      card: 'summary_large_image',
      title: entry.title,
      description: entry.metaDescription,
    },
  };
}

export default async function ProgrammaticKinshipPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const entry = KINSHIP_GUIDE_BY_SLUG.get(slug) ?? KINSHIP_GUIDES[0];
  const regionalResults = REGIONAL_PACK_LABELS.map((pack) => ({
    ...pack,
    result: calculatePublicLineageChain(entry.steps, pack.id),
  }));
  const related = KINSHIP_GUIDES.filter((g) => g.slug !== entry.slug).slice(0, 4);

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: entry.faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: '/' },
      { '@type': 'ListItem', position: 2, name: 'Kinship Dictionary', item: '/kinship' },
      { '@type': 'ListItem', position: 3, name: entry.title, item: `/kinship/${entry.slug}` },
    ],
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 space-y-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      <div className="space-y-4">
        <Link href="/kinship" className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:underline">
          <ArrowLeft className="w-3.5 h-3.5" /> All Indian Kinship Guides
        </Link>
        <div className="inline-flex items-center gap-1.5 ml-3 px-3 py-1 rounded-full bg-amber-100 text-amber-950 text-xs font-bold">
          <Compass className="w-3.5 h-3.5 text-amber-700" /> Regional Kinship Reference
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight">{entry.h1}</h1>
        <p className="text-sm sm:text-base text-stone-600 max-w-3xl leading-relaxed">{entry.culturalNote}</p>
      </div>

      {/* Position-0 Featured Snippet Quick Answer Card */}
      <section
        aria-label="Direct Answer"
        className="rounded-2xl border-l-4 border-emerald-700 bg-white border border-stone-200/90 p-5 sm:p-6 shadow-xs space-y-1.5"
      >
        <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-800">Quick Answer</h2>
        <p className="text-base sm:text-lg font-semibold text-stone-900 leading-relaxed">{entry.quickAnswer}</p>
      </section>

      {/* Live Interactive Calculator Pre-Populated for This Relationship */}
      <KinshipCalculator initialSteps={entry.steps} />

      {/* 7-Language Cross-Regional Comparison Table (Static SEO Crawl Richness) */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold text-stone-900">
          Across 7 Indian &amp; Diaspora Languages
        </h2>
        <div className="rounded-3xl border border-stone-200/80 bg-white overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#fdfbf7] border-b border-stone-200 text-stone-600 font-bold">
                <tr>
                  <th className="py-3.5 px-5">Language Pack</th>
                  <th className="py-3.5 px-5">Primary Term</th>
                  <th className="py-3.5 px-5">Native Script</th>
                  <th className="py-3.5 px-5">Region</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {regionalResults.map((row) => (
                  <tr key={row.id} className="hover:bg-emerald-50/40">
                    <td className="py-3.5 px-5 font-semibold text-stone-900">{row.label}</td>
                    <td className="py-3.5 px-5 font-bold text-emerald-900">{row.result.primary.titleLatin}</td>
                    <td className="py-3.5 px-5 text-amber-900 font-semibold">{row.result.primary.titleNative}</td>
                    <td className="py-3.5 px-5 text-stone-500 text-xs">{row.region}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Structured FAQs */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold text-stone-900">Frequently Asked Questions</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {entry.faqs.map((faq) => (
            <div key={faq.question} className="rounded-2xl border border-stone-200/80 bg-white p-5 space-y-2 shadow-2xs">
              <h3 className="font-bold text-sm text-stone-900 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                {faq.question}
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed pl-6">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Internal Linking Mesh */}
      <section className="space-y-4 pt-4 border-t border-stone-200">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-stone-900">Explore More Relationships</h2>
          <Link href="/kinship" className="text-xs font-semibold text-emerald-800 hover:underline">
            View all {KINSHIP_GUIDES.length} guides →
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {related.map((rel) => (
            <Link
              key={rel.slug}
              href={`/kinship/${rel.slug}`}
              className="rounded-2xl border border-stone-200 bg-white p-4 hover:border-emerald-700 transition-colors flex flex-col justify-between gap-2"
            >
              <div className="font-bold text-xs text-stone-900">{rel.title}</div>
              <span className="text-[11px] font-semibold text-emerald-800 inline-flex items-center gap-1">
                Read guide <ArrowRight className="w-3 h-3" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
