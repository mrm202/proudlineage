'use client';

import React, { useState } from 'react';
import { Heart, MapPin, Pause, Play, Sparkles, Volume2 } from 'lucide-react';

export type ShowcaseEdition = 'global' | 'india';

type SelectedKey = 'PRIMARY_ELDER' | 'DUAL_BOND' | 'YOUNGER_UNCLE' | 'MATERNAL_AUNT';

interface PreviewNode {
  initials: string;
  color: string;
  name: string;
  nativeName?: string;
  shortName: string;
  shortTag: string;
  badgeBg: string;
  dates: string;
  city: string;
  relation: string;
  relationNative?: string;
  why: string;
  lineage: string;
  voiceTitle: string;
  voiceQuote: string;
  duration: string;
}

interface EditionDataset {
  treeTitle: string;
  rootInitials: string;
  rootSubtitle: string;
  rootName: string;
  rootNative?: string;
  nodes: Record<SelectedKey, PreviewNode>;
}

const DATASETS: Record<ShowcaseEdition, EditionDataset> = {
  global: {
    treeTitle: 'Bennett & Sato Family Tree',
    rootInitials: 'AB',
    rootSubtitle: 'Paternal Grandfather • 1932–2009',
    rootName: 'Arthur Bennett',
    nodes: {
      PRIMARY_ELDER: {
        initials: 'EB',
        color: 'from-amber-500 to-orange-600',
        name: 'Edward Bennett',
        shortName: 'Edward',
        shortTag: 'Uncle · Twin #1',
        badgeBg: 'bg-amber-100 text-amber-900',
        dates: 'Born 1962 (Twin #1)',
        city: 'Toronto, Canada',
        relation: 'Paternal Elder Uncle',
        why: 'Born 14 minutes before your father (twin birth order preserved)',
        lineage: 'You → Thomas (Dad) → Arthur (Grandfather) → Edward',
        voiceTitle: 'Harbor lantern walk, winter 1974',
        voiceQuote: '“Dad taught us both to sail along the northern pier before dawn...”',
        duration: '01:42',
      },
      DUAL_BOND: {
        initials: 'CB',
        color: 'from-emerald-600 to-teal-700',
        name: 'Claire Bennett',
        shortName: 'Claire',
        shortTag: 'Dual Branch Tie',
        badgeBg: 'bg-emerald-100 text-emerald-900',
        dates: 'Born 1965',
        city: 'Dublin, Ireland',
        relation: 'Paternal & Maternal Aunt',
        why: 'Connected through both parents’ branches — both bonds displayed!',
        lineage: 'Married to Edward (Uncle) • Sister of Naomi (Mom)',
        voiceTitle: 'First transatlantic flight to Boston',
        voiceQuote: '“Grandma packed handwritten recipe cards in every suitcase...”',
        duration: '02:18',
      },
      YOUNGER_UNCLE: {
        initials: 'DB',
        color: 'from-sky-600 to-indigo-600',
        name: 'David Bennett',
        shortName: 'David',
        shortTag: 'Paternal Uncle',
        badgeBg: 'bg-sky-100 text-sky-900',
        dates: 'Birth date estimated (1967)',
        city: 'Chicago, USA',
        relation: 'Paternal Younger Uncle',
        why: 'Confirmed younger sibling via Zero-Login Elder Story Prompt',
        lineage: 'You → Thomas (Dad) → Arthur (Grandfather) → David',
        voiceTitle: '1987 Sunday workshop memories',
        voiceQuote: '“We tuned the shortwave radio in the garage every Sunday...”',
        duration: '01:05',
      },
      MATERNAL_AUNT: {
        initials: 'HS',
        color: 'from-rose-500 to-pink-600',
        name: 'Hana Sato',
        shortName: 'Hana',
        shortTag: 'Maternal Aunt',
        badgeBg: 'bg-rose-100 text-rose-900',
        dates: 'Born 1972',
        city: 'Kyoto, Japan',
        relation: 'Maternal Aunt',
        why: 'Maternal branch • Collaborates privately from overseas',
        lineage: 'You → Naomi (Mom) → Kenji (Grandfather) → Hana',
        voiceTitle: 'Cherry blossom picnic archive, 1981',
        voiceQuote: '“Even across oceans, Sunday voice clips kept every memory vivid...”',
        duration: '03:12',
      },
    },
  },
  india: {
    treeTitle: 'Sharma & Kapoor Family Tree',
    rootInitials: 'HS',
    rootSubtitle: 'Dada ji • 1932–2009',
    rootName: 'Harish Sharma',
    rootNative: 'हरीश चंद्र शर्मा',
    nodes: {
      PRIMARY_ELDER: {
        initials: 'RS',
        color: 'from-amber-500 to-orange-600',
        name: 'Ramesh Sharma',
        nativeName: 'रमेश शर्मा',
        shortName: 'Ramesh',
        shortTag: 'Tau • Twin #1',
        badgeBg: 'bg-amber-100 text-amber-900',
        dates: 'Born 1962 (Twin #1)',
        city: 'Jaipur, RJ',
        relation: 'Tau ji',
        relationNative: 'ताऊ जी',
        why: 'Born 14 minutes before your father (twin birth order preserved)',
        lineage: 'You → Rajesh (Papa) → Harish (Dada) → Ramesh',
        voiceTitle: 'Jaipur courtyard Diwali, 1974',
        voiceQuote: '“Papa used to light clay diyas all along the red sandstone roof...”',
        duration: '01:42',
      },
      DUAL_BOND: {
        initials: 'SS',
        color: 'from-emerald-600 to-teal-700',
        name: 'Sunita Sharma',
        nativeName: 'सुनीता शर्मा',
        shortName: 'Sunita',
        shortTag: 'Tai & Mausi',
        badgeBg: 'bg-emerald-100 text-emerald-900',
        dates: 'Born 1965',
        city: 'Mumbai, MH',
        relation: 'Tai ji & Mausi',
        relationNative: 'ताई जी · मौसी',
        why: 'Both paternal elder aunt AND maternal aunt — both bonds shown!',
        lineage: 'Married to Ramesh (Tau) • Sister of Kavita (Maa)',
        voiceTitle: 'First train ride from Lucknow to Dadar',
        voiceQuote: '“Maa packed fresh gujiyas in a brass dabba for our journey...”',
        duration: '02:18',
      },
      YOUNGER_UNCLE: {
        initials: 'VS',
        color: 'from-sky-600 to-indigo-600',
        name: 'Vikram Sharma',
        nativeName: 'विक्रम शर्मा',
        shortName: 'Vikram',
        shortTag: 'Chacha',
        badgeBg: 'bg-sky-100 text-sky-900',
        dates: 'Birth date unknown',
        city: 'Bengaluru, KA',
        relation: 'Chacha ji',
        relationNative: 'चाचा जी',
        why: 'Confirmed younger than Rajesh via elder family prompt',
        lineage: 'You → Rajesh (Papa) → Harish (Dada) → Vikram',
        voiceTitle: '1987 test match radio commentary',
        voiceQuote: '“We gathered around the Phillips transistor on Sunday morning...”',
        duration: '01:05',
      },
      MATERNAL_AUNT: {
        initials: 'MK',
        color: 'from-rose-500 to-pink-600',
        name: 'Meera Kapoor',
        nativeName: 'मीरा कपूर',
        shortName: 'Meera',
        shortTag: 'Mausi • NRI',
        badgeBg: 'bg-rose-100 text-rose-900',
        dates: 'Born 1972',
        city: 'San Jose, CA',
        relation: 'Mausi ji',
        relationNative: 'मौसी जी',
        why: 'Maternal branch • Collaborates privately from abroad',
        lineage: 'You → Kavita (Maa) → Mahendra (Nana) → Meera',
        voiceTitle: 'Nana’s 1934 monsoon memory',
        voiceQuote: '“Even 8,000 miles away, Sunday video calls kept the stories alive...”',
        duration: '03:12',
      },
    },
  },
};

const NODE_KEYS: SelectedKey[] = ['PRIMARY_ELDER', 'DUAL_BOND', 'YOUNGER_UNCLE', 'MATERNAL_AUNT'];

export function HeroTreePreview({ edition = 'global' }: { edition?: ShowcaseEdition }) {
  const [selected, setSelected] = useState<SelectedKey>('DUAL_BOND');
  const [playingVoice, setPlayingVoice] = useState(false);

  const dataset = DATASETS[edition];
  const active = dataset.nodes[selected];

  return (
    <div className="rounded-3xl border border-stone-200/80 bg-white shadow-[0_20px_50px_-15px_rgba(6,95,70,0.14)] overflow-hidden">
      {/* Warm Living Header */}
      <div className="px-5 py-3.5 bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-800 text-white flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 font-semibold">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400 animate-pulse" />
          <span>{dataset.treeTitle}</span>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-amber-100 text-[11px] font-medium">
          Tap a relative below
        </span>
      </div>

      {/* Sunlit Interactive Canopy Diagram */}
      <div className="p-5 sm:p-6 pedigree-grid border-b border-stone-200/70">
        {/* Grandfather Root Card */}
        <div className="flex justify-center mb-5">
          <div className="rounded-2xl border border-stone-200 bg-white px-4 py-2.5 shadow-sm flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-amber-100 text-amber-900 font-bold text-xs flex items-center justify-center">
              {dataset.rootInitials}
            </div>
            <div>
              <div className="text-[10px] font-semibold text-amber-800">{dataset.rootSubtitle}</div>
              <div className="text-xs font-bold text-stone-900">{dataset.rootName}</div>
              {dataset.rootNative && <div className="text-[11px] text-stone-500">{dataset.rootNative}</div>}
            </div>
          </div>
        </div>

        {/* Soft Canopy Connectors */}
        <div className="relative h-6 -mt-5 mb-2 mx-auto w-3/4 border-l-2 border-r-2 border-t-2 border-emerald-700/25 rounded-t-xl">
          <div className="absolute left-1/2 -top-2 h-8 w-0.5 bg-emerald-700/25" />
        </div>

        {/* Interactive Family Generation Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {NODE_KEYS.map((key) => {
            const item = dataset.nodes[key];
            const isSel = selected === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setSelected(key);
                  setPlayingVoice(false);
                }}
                className={`text-left rounded-2xl border p-2.5 transition-all cursor-pointer ${
                  isSel
                    ? 'border-emerald-700 bg-white ring-2 ring-emerald-700/20 shadow-md -translate-y-0.5'
                    : 'border-stone-200/90 bg-white/85 hover:bg-white hover:border-stone-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`h-7 w-7 rounded-full bg-gradient-to-br ${item.color} text-white text-[10px] font-bold flex items-center justify-center shrink-0`}
                  >
                    {item.initials}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-stone-900 truncate">{item.shortName}</div>
                    <span className={`inline-block text-[10px] font-semibold px-1.5 py-0.2 rounded-full ${item.badgeBg}`}>
                      {item.shortTag}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Relative Story & Relationship Card */}
      <div className="p-5 sm:p-6 bg-white space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`h-11 w-11 rounded-2xl bg-gradient-to-br ${active.color} text-white font-bold text-sm flex items-center justify-center shadow-sm shrink-0`}
            >
              {active.initials}
            </div>
            <div>
              <div className="text-base font-bold text-stone-900">
                {active.name}{' '}
                {active.nativeName && <span className="text-stone-400 font-normal text-sm">({active.nativeName})</span>}
              </div>
              <div className="text-xs text-stone-500 flex items-center gap-2 mt-0.5">
                <span>{active.dates}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-emerald-700" /> {active.city}
                </span>
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
              <Heart className="w-3 h-3 text-amber-600 fill-amber-500" />
              {active.relation}
            </span>
            {active.relationNative && (
              <div className="text-xs font-semibold text-emerald-800 mt-1">{active.relationNative}</div>
            )}
          </div>
        </div>

        <div className="rounded-xl bg-emerald-50/60 border border-emerald-200/60 px-3.5 py-2.5 text-xs space-y-1">
          <div className="font-semibold text-emerald-950 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-700 shrink-0" /> {active.why}
          </div>
          <div className="text-stone-600">{active.lineage}</div>
        </div>

        {/* Tactile Elder Voice Memory Pill */}
        <div className="rounded-xl bg-amber-50/70 border border-amber-200/70 p-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setPlayingVoice((p) => !p)}
              aria-label={playingVoice ? 'Pause story snippet' : 'Play story snippet'}
              className="h-9 w-9 rounded-full bg-amber-600 text-white flex items-center justify-center shrink-0 hover:bg-amber-700 transition-colors cursor-pointer"
            >
              {playingVoice ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-stone-900 truncate flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                {active.voiceTitle}
              </div>
              <div className="text-[11px] text-stone-600 italic truncate">{active.voiceQuote}</div>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-amber-900 bg-white px-2 py-1 rounded-full border border-amber-200 shrink-0">
            {playingVoice ? 'Playing...' : active.duration}
          </span>
        </div>
      </div>
    </div>
  );
}
