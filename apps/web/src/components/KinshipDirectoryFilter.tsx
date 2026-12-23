'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';

export interface GuideCardItem {
  slug: string;
  category: 'PATERNAL' | 'MATERNAL' | 'IN_LAW' | 'DESCENDANT';
  title: string;
  h1: string;
  culturalNote: string;
  primaryLatin: string;
  primaryNative: string;
}

const CATEGORIES: Array<{ id: 'PATERNAL' | 'MATERNAL' | 'IN_LAW' | 'DESCENDANT'; label: string; desc: string }> = [
  { id: 'PATERNAL', label: 'Paternal Side (Father’s Family)', desc: 'Seniority-aware titles for father’s brothers, sisters, and grandparents.' },
  { id: 'MATERNAL', label: 'Maternal Side (Nanihal)', desc: 'Mother’s brothers, sisters, spouses, and maternal grandparents.' },
  { id: 'IN_LAW', label: 'Marriage & In-Law Bonds', desc: 'Respect and sibling-seniority rules on husband’s and wife’s sides.' },
  { id: 'DESCENDANT', label: 'Nephews & Nieces', desc: 'Fraternal vs sororal branch distinctions (Bhatija vs Bhanja).' },
];

export function KinshipDirectoryFilter({ guides }: { guides: GuideCardItem[] }) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return guides;
    return guides.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.h1.toLowerCase().includes(q) ||
        g.primaryLatin.toLowerCase().includes(q) ||
        g.primaryNative.includes(q) ||
        g.culturalNote.toLowerCase().includes(q),
    );
  }, [guides, query]);

  return (
    <div className="space-y-10">
      <div className="relative max-w-lg">
        <Search className="w-4 h-4 text-emerald-700 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by relation or Hindi word (e.g. Tau, Bhanja, Damad, Devar)..."
          className="w-full pl-11 pr-4 py-3 rounded-full border border-stone-200 bg-white text-sm text-stone-900 shadow-2xs focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
        />
      </div>

      {CATEGORIES.map((cat) => {
        const items = filtered.filter((g) => g.category === cat.id);
        if (items.length === 0) return null;
        return (
          <section key={cat.id} className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-stone-900">{cat.label}</h2>
              <p className="text-xs text-stone-500 mt-0.5">{cat.desc}</p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((g) => (
                <Link
                  key={g.slug}
                  href={`/kinship/${g.slug}`}
                  className="group rounded-2xl border border-stone-200/90 bg-white p-5 hover:border-emerald-700 hover:shadow-md transition-all flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-bold text-amber-800">
                      {g.primaryLatin} ({g.primaryNative})
                    </div>
                    <h3 className="font-bold text-sm text-stone-900 mt-1 group-hover:text-emerald-900">{g.h1}</h3>
                    <p className="text-xs text-stone-500 mt-1.5 line-clamp-2">{g.culturalNote}</p>
                  </div>
                  <div className="text-xs font-semibold text-emerald-800 inline-flex items-center gap-1 pt-2 border-t border-stone-100">
                    Compare 7 languages <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
