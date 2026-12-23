'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Globe, Sparkles } from 'lucide-react';

export function HeaderEditionNav() {
  const pathname = usePathname() || '/';
  const isIndia = pathname.startsWith('/india') || pathname.startsWith('/kinship');

  return (
    <div className="flex items-center gap-3 sm:gap-4">
      <div
        role="tablist"
        aria-label="Platform Region Edition"
        className="inline-flex items-center p-1 rounded-full bg-stone-100 border border-stone-200/80"
      >
        <Link
          href="/"
          role="tab"
          aria-selected={!isIndia}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
            !isIndia
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>Global</span>
        </Link>
        <Link
          href="/india"
          role="tab"
          aria-selected={isIndia}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
            isIndia
              ? 'bg-amber-600 text-white shadow-xs'
              : 'text-stone-600 hover:text-emerald-900'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>India</span>
        </Link>
      </div>

      <Link href="/search" className="hidden lg:inline-block hover:text-emerald-900 transition-colors">
        Directory
      </Link>
    </div>
  );
}
