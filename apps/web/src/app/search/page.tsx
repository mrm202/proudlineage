'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { ArrowUpRight, Lock, Search } from 'lucide-react';

interface SearchResultRow {
  person_id: string;
  vault_id: string;
  vault_name: string;
  terminology_pack: string;
  gender: string;
  living_status: string;
  hometown: string | null;
  display_name: string;
  matched_name: string | null;
  lang_script: string | null;
  source_scope: 'PRIVATE_VAULT' | 'PUBLIC_ARCHIVE';
}

function SearchPageInner() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get('q') ?? '';
  const [query, setQuery] = useState(initialQ);
  const [scope, setScope] = useState<'all' | 'private' | 'public'>('all');
  const [loading, setLoading] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [variants, setVariants] = useState<string[]>([]);
  const [results, setResults] = useState<SearchResultRow[]>([]);
  const [searchedOnce, setSearchedOnce] = useState(false);

  const executeSearch = useCallback(
    async (qValue: string, scopeValue: 'all' | 'private' | 'public') => {
      const trimmed = qValue.trim();
      if (!trimmed) {
        setResults([]);
        setVariants([]);
        setSearchedOnce(false);
        return;
      }
      setLoading(true);
      try {
        const res = await apiFetch<{
          variants: string[];
          authenticated: boolean;
          results: SearchResultRow[];
        }>(`/v1/search?q=${encodeURIComponent(trimmed)}&scope=${scopeValue}`);
        setResults(res.results ?? []);
        setVariants(res.variants ?? []);
        setAuthenticated(Boolean(res.authenticated));
        setSearchedOnce(true);
      } catch {
        setResults([]);
        setSearchedOnce(true);
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    setQuery(initialQ);
    if (initialQ.trim()) {
      executeSearch(initialQ, scope);
    }
  }, [initialQ, scope, executeSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(query, scope);
  };

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-12 space-y-8">
      <div className="space-y-2 border-b border-stone-200 pb-6">
        <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900">
          Multilingual &amp; Phonetic Search
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight">
          Search Family Circles &amp; Heritage Records
        </h1>
        <p className="text-sm text-stone-600 max-w-2xl">
          Search across Latin and Indic scripts (Devanagari, Tamil, Gujarati, Bengali, Gurmukhi), family vaults, surnames, and ancestral hometowns. Living private members appear only when signed in.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-stone-200/80 shadow-sm rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-emerald-700 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Try a name, surname, city, or native script (e.g. Sharma, शर्मा, Jaipur)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 bg-[#fdfbf7] text-sm text-stone-900 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 rounded-full bg-emerald-800 text-white text-sm font-bold hover:bg-emerald-900 cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100 text-xs">
          <div className="flex items-center gap-2">
            {(
              [
                { id: 'all', label: 'All Accessible' },
                { id: 'private', label: 'My Private Vaults' },
                { id: 'public', label: 'Public Records' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScope(opt.id)}
                className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold cursor-pointer transition-colors ${
                  scope === opt.id
                    ? 'bg-emerald-800 text-white border-emerald-800'
                    : 'bg-white text-stone-700 border-stone-200 hover:border-emerald-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {!authenticated && (
            <Link href="/onboarding" className="inline-flex items-center gap-1.5 text-stone-700 hover:text-stone-900 underline">
              <Lock className="w-3.5 h-3.5" /> Sign in to include private vaults
            </Link>
          )}
        </div>
      </form>

      {variants.length > 1 && (
        <div className="text-xs text-stone-500 font-mono-meta">
          EXPANDED TRANSLITERATION VARIANTS: {variants.join(' · ')}
        </div>
      )}

      {searchedOnce && results.length === 0 && !loading && (
        <div className="rounded-xl border border-[#e4dfd7] bg-white p-8 text-center space-y-3">
          <p className="text-sm text-stone-700">No matches found for &ldquo;{query}&rdquo;.</p>
          <p className="text-xs text-stone-500">
            Start or sign in to your private Family Vault to add living relatives with complete DPDP privacy controls.
          </p>
          <Link
            href="/onboarding"
            className="inline-block px-4 py-2 rounded-md bg-stone-900 text-stone-50 text-xs font-medium hover:bg-stone-800"
          >
            Create Private Vault
          </Link>
        </div>
      )}

      {results.length > 0 && (
        <div className="grid sm:grid-cols-2 gap-4">
          {results.map((r) => (
            <Link
              key={`${r.vault_id}-${r.person_id}`}
              href={`/vault/${r.vault_id}?focus=${encodeURIComponent(r.person_id)}`}
              className="group rounded-xl border border-[#e4dfd7] bg-white p-5 hover:border-stone-900 transition-colors flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between text-[10px] font-mono-meta text-stone-500">
                  <span>{r.source_scope === 'PRIVATE_VAULT' ? 'PRIVATE VAULT' : 'PUBLIC HISTORICAL RECORD'}</span>
                  <ArrowUpRight className="w-4 h-4 text-stone-400 group-hover:text-stone-900" />
                </div>
                <div className="font-display text-xl text-stone-900 mt-1.5 group-hover:underline">
                  {r.display_name}
                </div>
                {r.matched_name && r.matched_name !== r.display_name && (
                  <div className="text-xs text-stone-500 mt-0.5">{r.matched_name}</div>
                )}
              </div>
              <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
                <span>{r.vault_name}</span>
                <span>{r.hometown ?? r.living_status}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="max-w-5xl mx-auto p-10 text-xs text-stone-500">Loading search...</div>}>
      <SearchPageInner />
    </Suspense>
  );
}
