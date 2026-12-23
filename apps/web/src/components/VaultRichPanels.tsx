'use client';

import React, { useMemo, useState } from 'react';
import type {
  DisplayQualifierMode,
  Gender,
  GraphDomain,
  HistoricalStatus,
  RelationshipType,
  TerminologyPackId,
} from '@proudlineage/contracts';
import { resolveKinship, type KinshipResolutionResult } from '@proudlineage/kinship-engine';
import { apiFetch } from '@/lib/api';
import { QrCodeSvg } from '@/components/QrCodeSvg';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Camera,
  CheckCircle2,
  Compass,
  CreditCard,
  Gift,
  HardDrive,
  Lock,
  MapPin,
  MessageSquareHeart,
  Printer,
  Sparkles,
  Users,
  Volume2,
  X,
} from 'lucide-react';

export interface VaultPersonItem {
  id: string;
  version_id: number;
  gender: Gender;
  living_status: string;
  privacy_class: string;
  birth_date: string | null;
  death_date: string | null;
  birth_order_ordinal: number | null;
  hometown: string | null;
  display_name: string;
  names: Array<{ lang_script: string; full_name: string; name_type: string; is_primary: boolean }>;
}

export interface VaultRelItem {
  id: string;
  graph_domain: GraphDomain;
  rel_type: RelationshipType;
  from_person_id: string;
  to_person_id: string;
  historical_status: HistoricalStatus;
}

export interface BillingStatusPayload {
  tier: string;
  status: string;
  market: string;
  person_count: number;
  person_limit: number | null;
  invite_count: number;
  invite_limit: number | null;
  editor_count?: number;
  editor_limit?: number;
  storage_limit_gb?: number;
  book_orders_count?: number;
  ai_minutes_used: number;
  ai_minutes_quota: number;
  providers: {
    razorpay_configured: boolean;
    stripe_configured: boolean;
  };
}

export function VaultDirectoryView({
  persons,
  kinshipBadges,
  onSelectAndFocus,
}: {
  persons: VaultPersonItem[];
  kinshipBadges: Record<string, KinshipResolutionResult>;
  onSelectAndFocus: (personId: string) => void;
}) {
  const [sortBy, setSortBy] = useState<'NAME' | 'BIRTH' | 'CITY'>('NAME');

  const sorted = useMemo(() => {
    const copy = [...persons];
    copy.sort((a, b) => {
      if (sortBy === 'BIRTH') return (a.birth_date ?? '9999').localeCompare(b.birth_date ?? '9999');
      if (sortBy === 'CITY') return (a.hometown ?? 'zzz').localeCompare(b.hometown ?? 'zzz');
      return a.display_name.localeCompare(b.display_name);
    });
    return copy;
  }, [persons, sortBy]);

  return (
    <div className="p-5 sm:p-8 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-stone-900">Family Directory ({persons.length})</h2>
          <p className="text-xs text-stone-500">Click any relative to focus and inspect their tree card.</p>
        </div>
        <div className="flex items-center gap-1.5 bg-stone-100 p-1 rounded-full text-xs">
          {(['NAME', 'BIRTH', 'CITY'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setSortBy(mode)}
              className={`px-3 py-1 rounded-full font-semibold cursor-pointer transition-colors ${
                sortBy === mode ? 'bg-emerald-800 text-white' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {mode === 'NAME' ? 'Name' : mode === 'BIRTH' ? 'Birth Year' : 'Hometown'}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#fdfbf7] border-b border-stone-200 text-stone-500 font-semibold">
              <tr>
                <th className="py-3 px-4">Relative</th>
                <th className="py-3 px-4">Kinship to Active Ego</th>
                <th className="py-3 px-4">Years</th>
                <th className="py-3 px-4">Hometown</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {sorted.map((p) => {
                const badge = kinshipBadges[p.id];
                const deva = p.names.find((n) => n.lang_script !== 'en')?.full_name;
                return (
                  <tr
                    key={p.id}
                    onClick={() => onSelectAndFocus(p.id)}
                    className="hover:bg-emerald-50/50 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold text-stone-900">{p.display_name}</div>
                      {deva && <div className="text-[11px] text-stone-500">{deva}</div>}
                    </td>
                    <td className="py-3 px-4">
                      {badge ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
                          {badge.primary.titleLatin}
                          <span className="text-emerald-800 font-normal">{badge.primary.titleNative}</span>
                        </span>
                      ) : (
                        <span className="text-stone-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-stone-600">
                      {p.birth_date || p.death_date
                        ? `${p.birth_date?.slice(0, 4) ?? '?'}–${p.death_date?.slice(0, 4) ?? ''}`
                        : '—'}
                    </td>
                    <td className="py-3 px-4 text-stone-600">{p.hometown ?? '—'}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 text-[10px] font-semibold">
                        {p.living_status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function VaultInsightsView({
  persons,
  relationships,
  onFilterByCity,
  onFocusPerson,
}: {
  persons: VaultPersonItem[];
  relationships: VaultRelItem[];
  onFilterByCity: (city: string) => void;
  onFocusPerson: (personId: string) => void;
}) {
  const stats = useMemo(() => {
    const total = persons.length;
    const living = persons.filter((p) => p.living_status === 'LIVING').length;
    const deceased = persons.filter((p) => p.living_status === 'DECEASED').length;
    const withBirth = persons.filter((p) => Boolean(p.birth_date)).length;
    const withCity = persons.filter((p) => Boolean(p.hometown)).length;
    const bilingual = persons.filter((p) => p.names.some((n) => n.lang_script !== 'en')).length;
    const completeness = total === 0 ? 0 : Math.min(100, Math.round(((withBirth + withCity + bilingual) / (total * 3)) * 100));

    const cityMap = new Map<string, number>();
    for (const p of persons) {
      if (p.hometown) cityMap.set(p.hometown, (cityMap.get(p.hometown) ?? 0) + 1);
    }
    const topCities = Array.from(cityMap.entries()).sort((a, b) => b[1] - a[1]);

    const oldest = persons
      .filter((p) => Boolean(p.birth_date))
      .sort((a, b) => (a.birth_date ?? '').localeCompare(b.birth_date ?? ''))[0];

    return { total, living, deceased, withBirth, bilingual, completeness, topCities, oldest };
  }, [persons]);

  return (
    <div className="p-5 sm:p-8 space-y-6">
      <div>
        <h2 className="text-lg font-bold text-stone-900">Family Heritage Insights</h2>
        <p className="text-xs text-stone-500">Live completeness, generational footprints, and ancestral hometowns.</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <div className="text-xs font-semibold text-stone-500 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-emerald-700" /> Total Members
          </div>
          <div className="text-3xl font-extrabold text-stone-900 mt-1">{stats.total}</div>
          <div className="text-[11px] text-stone-500 mt-1">
            {stats.living} living • {stats.deceased} ancestral
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <div className="text-xs font-semibold text-stone-500">Relationships</div>
          <div className="text-3xl font-extrabold text-stone-900 mt-1">{relationships.length}</div>
          <div className="text-[11px] text-stone-500 mt-1">Across biological, legal &amp; marital layers</div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <div className="text-xs font-semibold text-stone-500">Bilingual Profiles</div>
          <div className="text-3xl font-extrabold text-emerald-800 mt-1">{stats.bilingual}</div>
          <div className="text-[11px] text-stone-500 mt-1">Indic + Latin names indexed</div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <div className="text-xs font-semibold text-stone-500 flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-amber-600" /> Archive Completeness
          </div>
          <div className="text-3xl font-extrabold text-amber-700 mt-1">{stats.completeness}%</div>
          <div className="h-1.5 w-full bg-stone-100 rounded-full mt-2 overflow-hidden">
            <div className="h-full bg-emerald-700 rounded-full" style={{ width: `${stats.completeness}%` }} />
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-3">
          <div className="text-sm font-bold text-stone-900 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-700" /> Ancestral Hometowns &amp; Cities
          </div>
          {stats.topCities.length === 0 ? (
            <p className="text-xs text-stone-500">Add hometowns on member profiles to map family migrations.</p>
          ) : (
            <div className="space-y-2">
              {stats.topCities.map(([city, count]) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => onFilterByCity(city)}
                  className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl border border-stone-200/80 bg-[#fdfbf7] hover:border-emerald-700 text-xs cursor-pointer transition-colors"
                >
                  <span className="font-semibold text-stone-800">{city}</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold">
                    {count} {count === 1 ? 'person' : 'people'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-3">
          <div className="text-sm font-bold text-stone-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-600" /> Oldest Recorded Ancestor
          </div>
          {stats.oldest ? (
            <button
              type="button"
              onClick={() => onFocusPerson(stats.oldest!.id)}
              className="w-full text-left p-4 rounded-2xl border border-amber-200 bg-amber-50/70 hover:bg-amber-50 cursor-pointer transition-colors"
            >
              <div className="text-lg font-bold text-stone-900">{stats.oldest.display_name}</div>
              <div className="text-xs text-amber-900 font-semibold mt-1">
                Born {stats.oldest.birth_date} {stats.oldest.hometown ? `• ${stats.oldest.hometown}` : ''}
              </div>
              <div className="text-xs text-stone-600 mt-2 underline">View on Tree →</div>
            </button>
          ) : (
            <p className="text-xs text-stone-500">Add birth dates to uncover the oldest documented root.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function RelationshipPathFinder({
  persons,
  relationships,
  packId,
  qualifierMode,
  onHighlightPath,
}: {
  persons: VaultPersonItem[];
  relationships: VaultRelItem[];
  packId: TerminologyPackId;
  qualifierMode: DisplayQualifierMode;
  onHighlightPath: (personIds: Set<string> | null) => void;
}) {
  const [fromId, setFromId] = useState(persons[0]?.id ?? '');
  const [toId, setToId] = useState(persons[Math.min(1, persons.length - 1)]?.id ?? '');

  const personById = useMemo(() => new Map(persons.map((p) => [p.id, p])), [persons]);

  const resolved = useMemo(() => {
    if (!fromId || !toId) return null;
    return resolveKinship(
      {
        persons: persons.map((p) => ({
          id: p.id,
          gender: p.gender,
          birth_date: p.birth_date,
          birth_order_ordinal: p.birth_order_ordinal,
          display_name: p.display_name,
        })),
        relationships: relationships.map((r) => ({
          id: r.id,
          graph_domain: r.graph_domain,
          rel_type: r.rel_type,
          from_person_id: r.from_person_id,
          to_person_id: r.to_person_id,
          historical_status: r.historical_status,
        })),
        relativeAges: [],
      },
      fromId,
      toId,
      { terminologyPack: packId, displayQualifierMode: qualifierMode },
    );
  }, [persons, relationships, fromId, toId, packId, qualifierMode]);

  const pathNodeIds = useMemo(() => {
    if (!resolved) return new Set<string>();
    const s = new Set<string>([fromId, toId]);
    for (const tok of resolved.primary.tokens) {
      s.add(tok.fromPersonId);
      s.add(tok.toPersonId);
    }
    return s;
  }, [resolved, fromId, toId]);

  return (
    <div className="p-5 sm:p-8 max-w-4xl space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
          <Compass className="w-4 h-4" /> Connection Explorer
        </div>
        <h2 className="text-xl font-bold text-stone-900 mt-1">How are any two relatives connected?</h2>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-5 grid sm:grid-cols-2 gap-4 shadow-xs">
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1.5">From Person (Perspective)</label>
          <select
            value={fromId}
            onChange={(e) => setFromId(e.target.value)}
            className="w-full rounded-xl border border-stone-300 bg-[#fdfbf7] px-3 py-2 text-xs text-stone-900"
          >
            {persons.map((p) => (
              <option key={p.id} value={p.id}>
                {p.display_name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1.5">To Relative</label>
          <select
            value={toId}
            onChange={(e) => setToId(e.target.value)}
            className="w-full rounded-xl border border-stone-300 bg-[#fdfbf7] px-3 py-2 text-xs text-stone-900"
          >
            {persons.map((p) => (
              <option key={p.id} value={p.id}>
                {p.display_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {resolved && (
        <div className="rounded-3xl bg-gradient-to-br from-emerald-900 to-teal-900 text-white p-6 space-y-4 shadow-lg">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-emerald-200">
                {personById.get(fromId)?.display_name} calls {personById.get(toId)?.display_name}:
              </div>
              <div className="text-3xl sm:text-4xl font-extrabold mt-1">{resolved.primary.titleLatin}</div>
              <div className="text-xl font-bold text-amber-300 mt-0.5">{resolved.primary.titleNative}</div>
            </div>
            <button
              type="button"
              onClick={() => onHighlightPath(pathNodeIds)}
              className="px-4 py-2 rounded-full bg-amber-400 text-stone-950 text-xs font-bold hover:bg-amber-300 cursor-pointer"
            >
              Highlight Path on Tree →
            </button>
          </div>

          <p className="text-xs text-emerald-50/90 bg-white/10 rounded-xl p-3">{resolved.primary.explanation}</p>

          {resolved.primary.tokens.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="px-3 py-1 rounded-full bg-white text-stone-900 font-bold">
                {personById.get(fromId)?.display_name}
              </span>
              {resolved.primary.tokens.map((tok, i) => (
                <React.Fragment key={i}>
                  <ArrowRight className="w-3.5 h-3.5 text-amber-300" />
                  <span className="px-3 py-1 rounded-full bg-white/15 border border-white/20 text-white font-semibold">
                    {personById.get(tok.toPersonId)?.display_name ?? 'Relative'}
                  </span>
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function KeepsakeBookView({
  vaultId,
  vaultName,
  persons,
  relationships,
  voiceCount = 0,
  subscriptionTier,
  onOrderBook,
}: {
  vaultId: string;
  vaultName: string;
  persons: VaultPersonItem[];
  relationships: VaultRelItem[];
  voiceCount?: number;
  subscriptionTier: string;
  onOrderBook: (dedication: string) => void;
}) {
  const [bookTitle, setBookTitle] = useState(`${vaultName} Chronicle`);
  const [dedication, setDedication] = useState('For the next generation — may you always know where your roots began.');
  const [pageIdx, setPageIdx] = useState<0 | 1 | 2>(0);

  const cities = useMemo(
    () => Array.from(new Set(persons.map((p) => p.hometown).filter((c): c is string => Boolean(c)))),
    [persons],
  );
  const isPaid = subscriptionTier !== 'FREE';

  return (
    <div className="p-5 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
            <BookOpen className="w-4 h-4 text-amber-600" /> Heirloom Print Studio
          </span>
          <h2 className="text-xl font-bold text-stone-900 mt-1">Hardcover Family Chronicle &amp; Wall Poster</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-stone-300 bg-white text-stone-800 text-xs font-semibold hover:border-emerald-700 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print Preview
          </button>
          <button
            type="button"
            onClick={() => onOrderBook(dedication)}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900 shadow-sm cursor-pointer"
          >
            Order Hardcover Book (₹1,499 / $49)
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Controls */}
        <div className="lg:col-span-4 rounded-2xl border border-stone-200 bg-white p-5 space-y-4 shadow-xs">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Book Cover Title</label>
            <input
              value={bookTitle}
              onChange={(e) => setBookTitle(e.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-[#fdfbf7] px-3 py-2 text-xs text-stone-900"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Frontispiece Dedication</label>
            <textarea
              rows={3}
              value={dedication}
              onChange={(e) => setDedication(e.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-[#fdfbf7] px-3 py-2 text-xs text-stone-900"
            />
          </div>
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-stone-600">Preview Spread</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['Cover', 'Roots', 'People'] as const).map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setPageIdx(idx as 0 | 1 | 2)}
                  className={`py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    pageIdx === idx ? 'bg-emerald-800 text-white' : 'bg-stone-100 text-stone-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {!isPaid && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-[11px] text-amber-950">
              Free Core shows a preview edition. Order a Hardcover Linen Book or upgrade to Household Vault for clean heirloom printing.
            </div>
          )}
        </div>

        {/* Live Book Spread Mockup */}
        <div className="lg:col-span-8 rounded-3xl border border-stone-300 bg-white shadow-xl overflow-hidden min-h-[380px] flex flex-col justify-between">
          {pageIdx === 0 && (
            <div className="p-8 sm:p-12 bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 text-white flex-1 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-amber-300 font-semibold">
                <span>ARCHIVE EDITION</span>
                <span>{persons.length} RELATIVES · {relationships.length} TIES</span>
              </div>
              <div className="py-10 space-y-4">
                <h3 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">{bookTitle}</h3>
                <p className="text-sm text-emerald-100/90 italic max-w-lg">&ldquo;{dedication}&rdquo;</p>
              </div>
              <div className="text-xs text-emerald-200/80 border-t border-white/15 pt-4 flex justify-between">
                <span>Cities: {cities.slice(0, 4).join(' • ') || 'Multi-Generational Heritage'}</span>
                {!isPaid && <span className="text-amber-300 font-bold">PREVIEW WATERMARK</span>}
              </div>
            </div>
          )}

          {pageIdx === 1 && (
            <div className="p-8 space-y-5 flex-1">
              <div className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Chapter I · Ancestral Roots</div>
              <h3 className="text-2xl font-bold text-stone-900">Hometowns &amp; Generational Footprint</h3>
              <div className="grid sm:grid-cols-2 gap-3">
                {(cities.length > 0 ? cities : ['Family Origin Pending']).map((c) => (
                  <div key={c} className="rounded-xl border border-stone-200 bg-[#fdfbf7] p-3.5 text-xs">
                    <div className="font-bold text-stone-900">{c}</div>
                    <div className="text-stone-500 mt-0.5">
                      {persons.filter((p) => p.hometown === c).length} documented relative(s)
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {pageIdx === 2 && (
            <div className="p-8 space-y-4 flex-1">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
                  Chapter II · QR-Linked Biographical &amp; Voice Register
                </div>
                <span className="text-[11px] text-amber-800 font-semibold inline-flex items-center gap-1">
                  <Volume2 className="w-3.5 h-3.5" /> Scan QR to Hear Voice
                </span>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {persons.slice(0, 6).map((p) => {
                  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://proudlineage.app';
                  const qrTarget = `${origin}/vault/${vaultId}?focus=${p.id}`;
                  return (
                    <div key={p.id} className="rounded-xl border border-stone-200 p-3 flex items-center justify-between gap-3 text-xs bg-[#fdfbf7]">
                      <div className="space-y-0.5 min-w-0">
                        <div className="font-bold text-stone-900 truncate">{p.display_name}</div>
                        <div className="text-stone-500">
                          {p.birth_date?.slice(0, 4) ?? '?'}–{p.death_date?.slice(0, 4) ?? 'Present'} {p.hometown ? `• ${p.hometown}` : ''}
                        </div>
                        <div className="text-[10px] text-emerald-800 font-semibold pt-1">
                          {voiceCount > 0 ? 'QR Voice Story Ready' : 'Scan for Profile & Stories'}
                        </div>
                      </div>
                      <QrCodeSvg value={qrTarget} size={56} />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function BillingUpgradeModal({
  vaultId,
  billing,
  onClose,
}: {
  vaultId: string;
  billing: BillingStatusPayload | null;
  onClose: () => void;
}) {
  const [market, setMarket] = useState<'IN' | 'GL'>('IN');
  const [giftContact, setGiftContact] = useState('');
  const [giftCode, setGiftCode] = useState('');
  const [busyTier, setBusyTier] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const provider = market === 'IN' ? 'RAZORPAY' : 'STRIPE';

  const launchCheckout = async (
    tier:
      | 'HOUSEHOLD_VAULT'
      | 'INDIVIDUAL'
      | 'ADDON_VOICE_120'
      | 'ADDON_STORAGE_250'
      | 'PRINT_HARDCOVER_BOOK'
      | 'PRINT_FAN_POSTER'
      | 'ADDON_PRO_TOOLS'
      | 'ADDON_PHOTO_RESTORE'
      | 'GIFT_HOUSEHOLD_VAULT',
  ) => {
    setBusyTier(tier);
    setStatusMsg(null);
    try {
      const res = await apiFetch<{
        provider: string;
        session?: { url?: string };
        order?: { id?: string; amount?: number };
      }>(`/v1/vaults/${vaultId}/billing/checkout`, {
        method: 'POST',
        body: JSON.stringify({
          tier,
          provider,
          market,
          recipient_contact: tier === 'GIFT_HOUSEHOLD_VAULT' && giftContact.trim() ? giftContact.trim() : undefined,
        }),
      });
      if (res.session?.url) {
        window.location.href = res.session.url;
        return;
      }
      if (res.order?.id) {
        setStatusMsg(`Razorpay UPI order initialized (${res.order.id}). Configure Razorpay script on live domain to finish UPI payment.`);
        return;
      }
      setStatusMsg('Checkout session initialized.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Add Razorpay or Stripe keys in .env to launch live checkout.');
    } finally {
      setBusyTier(null);
    }
  };

  const redeemGift = async () => {
    if (!giftCode.trim()) return;
    setBusyTier('REDEEM');
    setStatusMsg(null);
    try {
      await apiFetch(`/v1/vaults/${vaultId}/billing/redeem-gift`, {
        method: 'POST',
        body: JSON.stringify({ code: giftCode.trim() }),
      });
      setStatusMsg('Gift code redeemed! Your vault is now upgraded to Household Vault.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Could not redeem gift voucher');
    } finally {
      setBusyTier(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-stone-950/55 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-3xl border border-stone-200 max-w-3xl w-full p-6 sm:p-8 shadow-2xl space-y-5 my-auto">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-950 text-xs font-bold">
              <CreditCard className="w-3.5 h-3.5 text-amber-700" /> Plans, Add-Ons &amp; Keepsakes
            </span>
            <h3 className="text-2xl font-extrabold text-stone-900 mt-2">
              Current Plan: {billing?.tier ?? 'FREE'}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-full bg-stone-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setMarket('IN')}
                className={`px-3 py-1 rounded-full cursor-pointer ${market === 'IN' ? 'bg-emerald-800 text-white' : 'text-stone-600'}`}
              >
                India (₹ UPI)
              </button>
              <button
                type="button"
                onClick={() => setMarket('GL')}
                className={`px-3 py-1 rounded-full cursor-pointer ${market === 'GL' ? 'bg-emerald-800 text-white' : 'text-stone-600'}`}
              >
                Global ($ Card)
              </button>
            </div>
            <button type="button" onClick={onClose} className="p-2 rounded-full hover:bg-stone-100 cursor-pointer">
              <X className="w-4 h-4 text-stone-500" />
            </button>
          </div>
        </div>

        {billing && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-2xl border border-stone-200 bg-[#fdfbf7] p-3">
              <div className="text-stone-500">Relatives</div>
              <div className="text-base font-extrabold text-stone-900">
                {billing.person_count} / {billing.person_limit ?? '∞'}
              </div>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-[#fdfbf7] p-3">
              <div className="text-stone-500">Family Editors</div>
              <div className="text-base font-extrabold text-stone-900">
                {billing.editor_count ?? 1} / {billing.editor_limit ?? 6}
              </div>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-[#fdfbf7] p-3">
              <div className="text-stone-500">Invitations</div>
              <div className="text-base font-extrabold text-stone-900">
                {billing.invite_count} / {billing.invite_limit ?? '∞'}
              </div>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-[#fdfbf7] p-3">
              <div className="text-stone-500">Voice AI / Storage</div>
              <div className="text-base font-extrabold text-stone-900">
                {billing.ai_minutes_used}/{billing.ai_minutes_quota}m · {billing.storage_limit_gb ?? 1}GB
              </div>
            </div>
          </div>
        )}

        {statusMsg && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950 font-medium">
            {statusMsg}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-gradient-to-br from-emerald-900 to-teal-900 text-white p-5 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="text-xs font-bold text-amber-300">BEST FOR FAMILIES</div>
              <div className="text-xl font-extrabold">
                Household Vault · {market === 'IN' ? '₹1,999/yr' : '$89/yr'}
              </div>
              <ul className="text-xs text-emerald-50 space-y-1">
                <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-amber-300" /> Unlimited relatives &amp; invitations</li>
                <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-amber-300" /> 6 editors + Branch Privacy locks</li>
                <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-amber-300" /> 50 GB archive + 120 AI story mins</li>
              </ul>
            </div>
            <button
              type="button"
              disabled={Boolean(busyTier)}
              onClick={() => launchCheckout('HOUSEHOLD_VAULT')}
              className="w-full py-2.5 rounded-full bg-amber-400 text-stone-950 text-xs font-bold hover:bg-amber-300 cursor-pointer"
            >
              {busyTier === 'HOUSEHOLD_VAULT'
                ? 'Starting checkout...'
                : `Upgrade · ${market === 'IN' ? '₹1,999 UPI' : '$89 Stripe'}`}
            </button>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-[#fdfbf7] p-5 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                <Gift className="w-3.5 h-3.5" /> GIFT A FAMILY VAULT
              </div>
              <div className="text-lg font-extrabold text-stone-900">
                1-Yr Gift Voucher · {market === 'IN' ? '₹1,999' : '$89'}
              </div>
              <p className="text-xs text-stone-600">
                Surprise parents or grandparents with a 1-year Household Vault membership code for Diwali or anniversaries.
              </p>
              <input
                value={giftContact}
                onChange={(e) => setGiftContact(e.target.value)}
                placeholder="Recipient WhatsApp or Email (optional)"
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
              />
            </div>
            <button
              type="button"
              disabled={Boolean(busyTier)}
              onClick={() => launchCheckout('GIFT_HOUSEHOLD_VAULT')}
              className="w-full py-2.5 rounded-full bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900 cursor-pointer"
            >
              Buy Gift Voucher ({market === 'IN' ? '₹1,999' : '$89'})
            </button>
          </div>
        </div>

        {/* Metered & Print Add-ons */}
        <div className="grid sm:grid-cols-3 gap-3 text-xs">
          <button
            type="button"
            disabled={Boolean(busyTier)}
            onClick={() => launchCheckout('ADDON_VOICE_120')}
            className="text-left rounded-2xl border border-stone-200 p-3.5 hover:border-emerald-700 cursor-pointer bg-white"
          >
            <div className="font-bold text-stone-900">120-Min Voice AI</div>
            <div className="text-emerald-800 font-extrabold mt-0.5">{market === 'IN' ? '₹299' : '$9.99'}</div>
          </button>
          <button
            type="button"
            disabled={Boolean(busyTier)}
            onClick={() => launchCheckout('ADDON_STORAGE_250')}
            className="text-left rounded-2xl border border-stone-200 p-3.5 hover:border-emerald-700 cursor-pointer bg-white"
          >
            <div className="font-bold text-stone-900 flex items-center gap-1"><HardDrive className="w-3.5 h-3.5 text-emerald-700" /> +250 GB Vault</div>
            <div className="text-emerald-800 font-extrabold mt-0.5">{market === 'IN' ? '₹499/yr' : '$14.99/yr'}</div>
          </button>
          <button
            type="button"
            disabled={Boolean(busyTier)}
            onClick={() => launchCheckout('PRINT_HARDCOVER_BOOK')}
            className="text-left rounded-2xl border border-stone-200 p-3.5 hover:border-emerald-700 cursor-pointer bg-white"
          >
            <div className="font-bold text-stone-900 flex items-center gap-1"><BookOpen className="w-3.5 h-3.5 text-amber-600" /> Hardcover Book</div>
            <div className="text-emerald-800 font-extrabold mt-0.5">{market === 'IN' ? '₹1,499' : '$49'}</div>
          </button>
          <button
            type="button"
            disabled={Boolean(busyTier)}
            onClick={() => launchCheckout('PRINT_FAN_POSTER')}
            className="text-left rounded-2xl border border-stone-200 p-3.5 hover:border-emerald-700 cursor-pointer bg-white"
          >
            <div className="font-bold text-stone-900 flex items-center gap-1"><Compass className="w-3.5 h-3.5 text-emerald-700" /> Fan Chart Poster</div>
            <div className="text-emerald-800 font-extrabold mt-0.5">{market === 'IN' ? '₹699' : '$29'}</div>
          </button>
          <button
            type="button"
            disabled={Boolean(busyTier)}
            onClick={() => launchCheckout('ADDON_PRO_TOOLS')}
            className="text-left rounded-2xl border border-stone-200 p-3.5 hover:border-emerald-700 cursor-pointer bg-white"
          >
            <div className="font-bold text-stone-900 flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Pro Diagnostics</div>
            <div className="text-emerald-800 font-extrabold mt-0.5">{market === 'IN' ? '₹499/yr' : '$14.99/yr'}</div>
          </button>
          <button
            type="button"
            disabled={Boolean(busyTier)}
            onClick={() => launchCheckout('ADDON_PHOTO_RESTORE')}
            className="text-left rounded-2xl border border-stone-200 p-3.5 hover:border-emerald-700 cursor-pointer bg-white"
          >
            <div className="font-bold text-stone-900 flex items-center gap-1"><Camera className="w-3.5 h-3.5 text-rose-600" /> 10x AI Photo Restore</div>
            <div className="text-emerald-800 font-extrabold mt-0.5">{market === 'IN' ? '₹199' : '$4.99'}</div>
          </button>
        </div>

        {/* Gift Code Redemption */}
        <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-stone-100">
          <input
            value={giftCode}
            onChange={(e) => setGiftCode(e.target.value)}
            placeholder="Have a gift voucher? Enter PL-GIFT-XXXX"
            className="flex-1 rounded-full border border-stone-300 bg-[#fdfbf7] px-4 py-2 text-xs text-stone-900"
          />
          <button
            type="button"
            disabled={Boolean(busyTier) || !giftCode.trim()}
            onClick={redeemGift}
            className="px-5 py-2 rounded-full border border-emerald-800 text-emerald-900 text-xs font-bold hover:bg-emerald-50 disabled:opacity-40 cursor-pointer"
          >
            Redeem Code
          </button>
        </div>
      </div>
    </div>
  );
}

export function FanChartView({
  persons,
  relationships,
  anchorPersonId,
  onSelectPerson,
  onOrderPoster,
}: {
  persons: VaultPersonItem[];
  relationships: VaultRelItem[];
  anchorPersonId: string;
  onSelectPerson: (personId: string) => void;
  onOrderPoster: () => void;
}) {
  const [filterMode, setFilterMode] = useState<'BRANCH' | 'CITY' | 'COMPLETENESS'>('BRANCH');
  const byId = useMemo(() => new Map(persons.map((p) => [p.id, p])), [persons]);

  // Build 4 concentric ancestor/relative rings outward from active anchor
  const rings = useMemo(() => {
    const parentsOf = new Map<string, string[]>();
    const childrenOf = new Map<string, string[]>();
    for (const r of relationships) {
      if (r.graph_domain === 'BIO_PARENTAGE' || r.graph_domain === 'LEGAL_SOCIAL') {
        const ps = parentsOf.get(r.to_person_id) ?? [];
        ps.push(r.from_person_id);
        parentsOf.set(r.to_person_id, ps);
        const cs = childrenOf.get(r.from_person_id) ?? [];
        cs.push(r.to_person_id);
        childrenOf.set(r.from_person_id, cs);
      }
    }

    const r1: string[] = [];
    const r2: string[] = [];
    const r3: string[] = [];
    const visited = new Set<string>([anchorPersonId]);

    const addNeighbors = (seed: string[], dest: string[], map: Map<string, string[]>) => {
      for (const id of seed) {
        for (const nxt of map.get(id) ?? []) {
          if (!visited.has(nxt)) {
            visited.add(nxt);
            dest.push(nxt);
          }
        }
      }
    };

    addNeighbors([anchorPersonId], r1, parentsOf);
    if (r1.length === 0) addNeighbors([anchorPersonId], r1, childrenOf);
    addNeighbors(r1, r2, parentsOf);
    if (r2.length === 0) addNeighbors(r1, r2, childrenOf);
    addNeighbors(r2, r3, parentsOf);
    // Include remaining relatives smoothly in outer ring up to 16 slots
    for (const p of persons) {
      if (!visited.has(p.id) && r3.length < 16) {
        visited.add(p.id);
        r3.push(p.id);
      }
    }
    return [r1, r2, r3];
  }, [persons, relationships, anchorPersonId]);

  const describeArc = (cx: number, cy: number, rIn: number, rOut: number, startDeg: number, endDeg: number) => {
    const rad = (d: number) => ((d - 180) * Math.PI) / 180;
    const x1 = cx + rOut * Math.cos(rad(startDeg));
    const y1 = cy + rOut * Math.sin(rad(startDeg));
    const x2 = cx + rOut * Math.cos(rad(endDeg));
    const y2 = cy + rOut * Math.sin(rad(endDeg));
    const x3 = cx + rIn * Math.cos(rad(endDeg));
    const y3 = cy + rIn * Math.sin(rad(endDeg));
    const x4 = cx + rIn * Math.cos(rad(startDeg));
    const y4 = cy + rIn * Math.sin(rad(startDeg));
    const large = endDeg - startDeg > 180 ? 1 : 0;
    return `M ${x1} ${y1} A ${rOut} ${rOut} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${rIn} ${rIn} 0 ${large} 0 ${x4} ${y4} Z`;
  };

  const getColor = (p: VaultPersonItem | undefined, idx: number, ringIdx: number) => {
    if (!p) return '#f5f5f4';
    if (filterMode === 'COMPLETENESS') {
      const score = (p.birth_date ? 1 : 0) + (p.hometown ? 1 : 0) + (p.names.some((n) => n.lang_script !== 'en') ? 1 : 0);
      return score === 3 ? '#047857' : score === 2 ? '#d97706' : '#e11d48';
    }
    if (filterMode === 'CITY') {
      const cityColors = ['#065f46', '#0284c7', '#b45309', '#7c3aed', '#0f766e'];
      const hash = (p.hometown ?? '').split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
      return p.hometown ? cityColors[hash % cityColors.length] : '#a8a29e';
    }
    const branchPalettes = [
      ['#065f46', '#b45309'],
      ['#047857', '#0d9488', '#d97706', '#ea580c'],
      ['#10b981', '#14b8a6', '#f59e0b', '#f97316', '#0284c7', '#6366f1'],
    ];
    const pal = branchPalettes[ringIdx] ?? branchPalettes[2];
    return pal[idx % pal.length];
  };

  const centerPerson = byId.get(anchorPersonId) ?? persons[0];

  return (
    <div className="p-5 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
            <Compass className="w-4 h-4" /> Concentric Family Fan Chart
          </span>
          <h2 className="text-xl font-bold text-stone-900 mt-1">Generational Rings from {centerPerson?.display_name ?? 'Active Ego'}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full bg-stone-100 p-1 text-xs font-semibold">
            {(
              [
                { id: 'BRANCH', label: 'Family Lines' },
                { id: 'CITY', label: 'Birth Cities' },
                { id: 'COMPLETENESS', label: 'Data Gaps' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                className={`px-3 py-1 rounded-full cursor-pointer ${
                  filterMode === f.id ? 'bg-emerald-800 text-white' : 'text-stone-600'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onOrderPoster}
            className="px-4 py-2 rounded-full bg-amber-400 text-stone-950 text-xs font-bold hover:bg-amber-300 cursor-pointer shadow-xs"
          >
            Order Framed Poster (₹699 / $29)
          </button>
        </div>
      </div>

      <div className="rounded-3xl border border-stone-200 bg-white p-4 sm:p-6 shadow-xs flex justify-center overflow-x-auto">
        <svg viewBox="0 0 780 430" className="w-full max-w-[760px] h-auto">
          {rings.map((ids, rIdx) => {
            const slots = Math.max(ids.length, 1);
            const span = 180 / slots;
            const rIn = 85 + rIdx * 95;
            const rOut = rIn + 88;
            return ids.map((pid, idx) => {
              const p = byId.get(pid);
              const startDeg = idx * span + 0.8;
              const endDeg = (idx + 1) * span - 0.8;
              const midRad = (((startDeg + endDeg) / 2 - 180) * Math.PI) / 180;
              const labelR = (rIn + rOut) / 2;
              const lx = 390 + labelR * Math.cos(midRad);
              const ly = 395 + labelR * Math.sin(midRad);
              return (
                <g key={pid} onClick={() => onSelectPerson(pid)} className="cursor-pointer group">
                  <path
                    d={describeArc(390, 395, rIn, rOut, startDeg, endDeg)}
                    fill={getColor(p, idx, rIdx)}
                    opacity={0.92}
                    stroke="#ffffff"
                    strokeWidth={2}
                    className="group-hover:opacity-100 transition-opacity"
                  />
                  <text
                    x={lx}
                    y={ly}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#ffffff"
                    fontSize={ids.length > 8 ? 9 : 11}
                    fontWeight="700"
                  >
                    {(p?.display_name ?? 'Relative').split(' ')[0].slice(0, 11)}
                  </text>
                </g>
              );
            });
          })}

          {centerPerson && (
            <g onClick={() => onSelectPerson(centerPerson.id)} className="cursor-pointer">
              <circle cx={390} cy={395} r={76} fill="#1c1917" stroke="#fbbf24" strokeWidth={4} />
              <text x={390} y={385} textAnchor="middle" fill="#fbbf24" fontSize={10} fontWeight="700">
                CENTER PIVOT
              </text>
              <text x={390} y={404} textAnchor="middle" fill="#ffffff" fontSize={13} fontWeight="800">
                {centerPerson.display_name.split(' ')[0]}
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}

export function TreeDiagnosticsView({
  persons,
  relationships,
  subscriptionTier,
  onSelectPerson,
  onUpgrade,
}: {
  persons: VaultPersonItem[];
  relationships: VaultRelItem[];
  subscriptionTier: string;
  onSelectPerson: (personId: string) => void;
  onUpgrade: () => void;
}) {
  const analysis = useMemo(() => {
    const byId = new Map(persons.map((p) => [p.id, p]));
    const items: Array<{ id: string; severity: 'HIGH' | 'MEDIUM' | 'LOW'; personId: string; title: string; detail: string }> = [];
    for (const r of relationships) {
      if (r.rel_type === 'BIO_PARENT_OF') {
        const parent = byId.get(r.from_person_id);
        const child = byId.get(r.to_person_id);
        if (parent?.birth_date && child?.birth_date) {
          const gap = Number(child.birth_date.slice(0, 4)) - Number(parent.birth_date.slice(0, 4));
          if (gap < 13) {
            items.push({
              id: `age-${r.id}`,
              severity: 'HIGH',
              personId: child.id,
              title: `Parent age check: ${parent.display_name} -> ${child.display_name}`,
              detail: `Recorded gap is ${gap} years. Verify birth dates.`,
            });
          }
        }
      }
    }
    const seen = new Map<string, string>();
    for (const p of persons) {
      if (p.birth_date && p.death_date && p.death_date < p.birth_date) {
        items.push({
          id: `death-${p.id}`,
          severity: 'HIGH',
          personId: p.id,
          title: `Timeline error on ${p.display_name}`,
          detail: `Death date (${p.death_date}) precedes birth date (${p.birth_date}).`,
        });
      }
      if (!p.birth_date || !p.hometown) {
        items.push({
          id: `gap-${p.id}`,
          severity: 'LOW',
          personId: p.id,
          title: `Incomplete profile: ${p.display_name}`,
          detail: `Missing ${[!p.birth_date ? 'birth date' : null, !p.hometown ? 'hometown' : null].filter(Boolean).join(' & ')}.`,
        });
      }
      const norm = p.display_name.trim().toLowerCase();
      const dup = seen.get(`${p.gender}:${norm}`);
      if (dup && dup !== p.id) {
        items.push({
          id: `dup-${p.id}`,
          severity: 'MEDIUM',
          personId: p.id,
          title: `Possible duplicate relative: ${p.display_name}`,
          detail: `Identical name and gender found in vault.`,
        });
      } else {
        seen.set(`${p.gender}:${norm}`, p.id);
      }
    }
    const unlocked = subscriptionTier !== 'FREE';
    const health = Math.max(30, Math.min(100, 100 - items.filter((i) => i.severity !== 'LOW').length * 12 - items.length * 2));
    return { items, visible: unlocked ? items : items.slice(0, 2), lockedCount: unlocked ? 0 : Math.max(0, items.length - 2), unlocked, health };
  }, [persons, relationships, subscriptionTier]);

  return (
    <div className="p-5 sm:p-8 space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
            <AlertTriangle className="w-4 h-4 text-amber-600" /> Pro Tools Consistency Checker
          </span>
          <h2 className="text-xl font-bold text-stone-900 mt-1">Tree Health Score: {analysis.health}%</h2>
        </div>
        <span className="px-3 py-1 rounded-full bg-stone-100 text-xs font-bold text-stone-700">
          {analysis.items.length} findings across {persons.length} relatives
        </span>
      </div>

      <div className="space-y-3">
        {analysis.visible.map((issue) => (
          <div key={issue.id} className="rounded-2xl border border-stone-200 bg-white p-4 flex items-center justify-between gap-4 shadow-2xs">
            <div className="space-y-1">
              <span
                className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  issue.severity === 'HIGH'
                    ? 'bg-rose-100 text-rose-800'
                    : issue.severity === 'MEDIUM'
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-stone-100 text-stone-600'
                }`}
              >
                {issue.severity}
              </span>
              <div className="font-bold text-sm text-stone-900">{issue.title}</div>
              <div className="text-xs text-stone-600">{issue.detail}</div>
            </div>
            <button
              type="button"
              onClick={() => onSelectPerson(issue.personId)}
              className="px-3.5 py-1.5 rounded-full border border-stone-300 text-xs font-semibold hover:border-emerald-700 cursor-pointer shrink-0"
            >
              Inspect →
            </button>
          </div>
        ))}
      </div>

      {!analysis.unlocked && analysis.lockedCount > 0 && (
        <div className="rounded-3xl bg-gradient-to-br from-emerald-900 to-teal-900 text-white p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" /> {analysis.lockedCount} MORE CONSISTENCY &amp; DUPLICATE FINDINGS LOCKED
            </div>
            <p className="text-sm text-emerald-50">
              Unlock full duplicate detection, chronological conflict reports, and incomplete-branch checklists with Pro Tools or Household Vault.
            </p>
          </div>
          <button
            type="button"
            onClick={onUpgrade}
            className="px-5 py-2.5 rounded-full bg-amber-400 text-stone-950 text-xs font-bold hover:bg-amber-300 cursor-pointer shrink-0"
          >
            Unlock Pro Tools (₹499 / $14.99)
          </button>
        </div>
      )}
    </div>
  );
}

export function CourtyardFeedView({
  events,
  voiceMemories,
  isPublicReadOnly,
  onPostMoment,
  onRestorePhotoUpgrade,
}: {
  events: Array<{ id: string; title: string; description: string | null; event_date: string | null; person_name: string | null }>;
  voiceMemories: Array<{ id: string; person_name: string | null; prompt_text: string | null; transcript_text: string | null; created_at: string }>;
  isPublicReadOnly: boolean;
  onPostMoment: (title: string, description: string) => Promise<void>;
  onRestorePhotoUpgrade: () => void;
}) {
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [posting, setPosting] = useState(false);

  const submitPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isPublicReadOnly) return;
    setPosting(true);
    try {
      await onPostMoment(title.trim(), note.trim());
      setTitle('');
      setNote('');
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="p-5 sm:p-8 space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
            <MessageSquareHeart className="w-4 h-4" /> Private Family Courtyard
          </span>
          <h2 className="text-xl font-bold text-stone-900 mt-1">Stories, Photos &amp; Milestones</h2>
        </div>

        <button
          type="button"
          onClick={onRestorePhotoUpgrade}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-50 border border-rose-200 text-rose-900 text-xs font-bold hover:bg-rose-100 cursor-pointer"
        >
          <Camera className="w-3.5 h-3.5 text-rose-600" /> AI Restore Old Photo (₹199 / $4.99)
        </button>
      </div>

      {!isPublicReadOnly && (
        <form onSubmit={submitPost} className="rounded-2xl border border-stone-200 bg-white p-5 space-y-3 shadow-xs">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Share a family moment, anniversary, or blessing..."
            className="w-full rounded-xl border border-stone-300 bg-[#fdfbf7] px-3.5 py-2.5 text-xs text-stone-900"
          />
          <div className="flex gap-2">
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add story details or location..."
              className="flex-1 rounded-xl border border-stone-300 bg-[#fdfbf7] px-3.5 py-2 text-xs text-stone-900"
            />
            <button
              type="submit"
              disabled={posting || !title.trim()}
              className="px-5 py-2 rounded-full bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900 disabled:opacity-40 cursor-pointer"
            >
              {posting ? 'Posting...' : 'Share to Family'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {voiceMemories.map((vm) => (
          <div key={vm.id} className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-amber-900">
              <span className="inline-flex items-center gap-1.5"><Volume2 className="w-3.5 h-3.5" /> Voice Memory by {vm.person_name ?? 'Elder'}</span>
              <span className="text-stone-400 font-normal">{vm.created_at.slice(0, 10)}</span>
            </div>
            {vm.prompt_text && <div className="text-xs font-bold text-stone-900">&ldquo;{vm.prompt_text}&rdquo;</div>}
            {vm.transcript_text && <p className="text-xs text-stone-700 leading-relaxed">{vm.transcript_text}</p>}
          </div>
        ))}

        {events.map((ev) => (
          <div key={ev.id} className="rounded-2xl border border-stone-200 bg-white p-4 space-y-1 shadow-2xs">
            <div className="flex items-center justify-between text-[11px] text-stone-500 font-semibold">
              <span>{ev.person_name ?? 'Family Event'}</span>
              <span>{ev.event_date ?? 'Undated'}</span>
            </div>
            <div className="font-bold text-sm text-stone-900">{ev.title}</div>
            {ev.description && <p className="text-xs text-stone-600">{ev.description}</p>}
          </div>
        ))}

        {voiceMemories.length === 0 && events.length === 0 && (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 text-xs text-stone-500">
            No family feed posts yet. Share a milestone or send an Elder Story Prompt from the Stories drawer!
          </div>
        )}
      </div>
    </div>
  );
}
