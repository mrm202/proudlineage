'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  calculatePublicLineageChain,
  TERMINOLOGY_PACKS,
  type PublicCalculatorStep,
} from '@proudlineage/kinship-engine';
import type { TerminologyPackId } from '@proudlineage/contracts';
import { ArrowRight, Compass, Plus, RotateCcw, Sparkles } from 'lucide-react';

const STEP_LABELS: Record<PublicCalculatorStep, { en: string; hi: string; tint: string }> = {
  FATHER: { en: 'Father', hi: 'पिता', tint: 'bg-sky-50 border-sky-200 text-sky-900 hover:border-sky-400' },
  MOTHER: { en: 'Mother', hi: 'माँ', tint: 'bg-rose-50 border-rose-200 text-rose-900 hover:border-rose-400' },
  ELDER_BROTHER: { en: 'Elder Brother', hi: 'बड़े भाई', tint: 'bg-amber-50 border-amber-200 text-amber-900 hover:border-amber-400' },
  YOUNGER_BROTHER: { en: 'Younger Brother', hi: 'छोटे भाई', tint: 'bg-amber-50 border-amber-200 text-amber-900 hover:border-amber-400' },
  SISTER: { en: 'Sister', hi: 'बहन', tint: 'bg-purple-50 border-purple-200 text-purple-900 hover:border-purple-400' },
  SON: { en: 'Son', hi: 'बेटा', tint: 'bg-emerald-50 border-emerald-200 text-emerald-900 hover:border-emerald-400' },
  DAUGHTER: { en: 'Daughter', hi: 'बेटी', tint: 'bg-emerald-50 border-emerald-200 text-emerald-900 hover:border-emerald-400' },
  WIFE: { en: 'Wife', hi: 'पत्नी', tint: 'bg-orange-50 border-orange-200 text-orange-900 hover:border-orange-400' },
  HUSBAND: { en: 'Husband', hi: 'पति', tint: 'bg-indigo-50 border-indigo-200 text-indigo-900 hover:border-indigo-400' },
};

const PRESETS: Array<{ label: string; steps: PublicCalculatorStep[] }> = [
  { label: "Father's elder brother's wife", steps: ['FATHER', 'ELDER_BROTHER', 'WIFE'] },
  { label: "Father's younger brother", steps: ['FATHER', 'YOUNGER_BROTHER'] },
  { label: "Mother's brother's wife", steps: ['MOTHER', 'ELDER_BROTHER', 'WIFE'] },
  { label: "Husband's younger brother", steps: ['HUSBAND', 'YOUNGER_BROTHER'] },
];

export function KinshipCalculator({ initialSteps }: { initialSteps?: PublicCalculatorStep[] }) {
  const [steps, setSteps] = useState<PublicCalculatorStep[]>(
    initialSteps && initialSteps.length > 0 ? initialSteps : ['FATHER', 'ELDER_BROTHER', 'WIFE'],
  );
  const [packId, setPackId] = useState<TerminologyPackId>('hi-IN-north');
  const [customOverride, setCustomOverride] = useState('');
  const [hydrated, setHydrated] = useState(false);

  React.useEffect(() => {
    setHydrated(true);
  }, []);

  const result = useMemo(() => {
    const overrides: Record<string, string> = {};
    if (customOverride.trim()) {
      const base = calculatePublicLineageChain(steps, packId);
      overrides[base.primary.ruleKey] = customOverride.trim();
    }
    return calculatePublicLineageChain(steps, packId, overrides);
  }, [steps, packId, customOverride]);

  const addStep = (step: PublicCalculatorStep) => {
    if (steps.length >= 5) return;
    setSteps((prev) => [...prev, step]);
  };

  return (
    <div
      id="calculator"
      className="rounded-3xl border border-stone-200/80 bg-white shadow-[0_14px_40px_-15px_rgba(28,25,23,0.08)] overflow-hidden"
    >
      {/* Header */}
      <div className="px-6 py-5 border-b border-stone-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-gradient-to-r from-amber-50/70 via-white to-emerald-50/70">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
            <Compass className="w-4 h-4 text-amber-600" /> Interactive Kinship Explorer
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900 mt-0.5">
            What do you call any relative in your language?
          </h2>
        </div>

        <div className="inline-flex flex-wrap gap-1 p-1.5 rounded-2xl bg-stone-100/90 border border-stone-200/70">
          {Object.values(TERMINOLOGY_PACKS).map((pack) => (
            <button
              key={pack.id}
              type="button"
              onClick={() => setPackId(pack.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                packId === pack.id
                  ? 'bg-emerald-800 text-white shadow-sm'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-white/60'
              }`}
            >
              {pack.id === 'hi-IN-north'
                ? 'Hindi'
                : pack.id === 'hi-IN-bihari'
                  ? 'Bihari'
                  : pack.id === 'en-IN'
                    ? 'English (IN)'
                    : pack.id === 'mr-IN'
                      ? 'Marathi'
                      : pack.id === 'gu-IN'
                        ? 'Gujarati'
                        : pack.id === 'ta-IN'
                          ? 'Tamil'
                          : 'Punjabi'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-stone-100">
        {/* Path Playground */}
        <div className="lg:col-span-7 p-6 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-stone-500 mr-1">Try popular:</span>
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setSteps(p.steps)}
                className="text-xs font-medium px-3 py-1.5 rounded-full border border-stone-200 bg-[#fdfbf7] text-stone-700 hover:border-emerald-700 hover:text-emerald-900 hover:bg-emerald-50/50 transition-all cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="pedigree-grid rounded-2xl border border-stone-200/80 p-4 min-h-[82px] flex flex-wrap items-center gap-2">
            <span className="px-3 py-1.5 rounded-full bg-emerald-800 text-white text-xs font-bold shadow-xs">
              You
            </span>
            {steps.map((s, idx) => (
              <React.Fragment key={`${s}-${idx}`}>
                <ArrowRight className="w-4 h-4 text-emerald-700/50" />
                <span className="px-3 py-1.5 rounded-full bg-white border border-stone-200 shadow-xs text-xs font-semibold text-stone-800 inline-flex items-center gap-1.5">
                  <span>{STEP_LABELS[s].en}</span>
                  <span className="text-stone-400 font-normal">{STEP_LABELS[s].hi}</span>
                  {steps.length > 1 && (
                    <button
                      type="button"
                      aria-label="Remove hop"
                      onClick={() => setSteps((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-stone-400 hover:text-rose-600 ml-0.5 cursor-pointer font-bold"
                    >
                      ×
                    </button>
                  )}
                </span>
              </React.Fragment>
            ))}
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-stone-500">
              <span className="font-semibold text-stone-700">Build your own chain (up to 5 steps)</span>
              <button
                type="button"
                onClick={() => {
                  setSteps(['FATHER']);
                  setCustomOverride('');
                }}
                className="inline-flex items-center gap-1 font-medium text-stone-600 hover:text-emerald-800 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Start over
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(STEP_LABELS) as PublicCalculatorStep[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => addStep(st)}
                  disabled={steps.length >= 5}
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border disabled:opacity-40 transition-all cursor-pointer ${STEP_LABELS[st].tint}`}
                >
                  <Plus className="w-3.5 h-3.5 opacity-70" /> {STEP_LABELS[st].en}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Vibrant Living Answer Card */}
        <div className="lg:col-span-5 p-6 bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 text-white flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-emerald-200">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" /> In your family
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/10 text-[11px] font-medium">
                {hydrated ? `${result.computedInMs} ms` : 'Instant'}
              </span>
            </div>

            <div>
              <div className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-none">
                {result.primary.titleLatin}
              </div>
              <div className="flex items-baseline gap-2.5 mt-2">
                <span className="text-2xl text-amber-300 font-bold">{result.primary.titleNative}</span>
                {result.primary.alternateLatin && (
                  <span className="text-xs text-emerald-100/80">also called {result.primary.alternateLatin}</span>
                )}
              </div>
            </div>

            <p className="text-xs text-emerald-50/90 leading-relaxed bg-white/10 rounded-xl p-3 border border-white/10">
              {result.primary.titleEnglish} — {result.primary.explanation}
            </p>

            <input
              type="text"
              value={customOverride}
              onChange={(e) => setCustomOverride(e.target.value)}
              placeholder="Call them something else? Try typing (e.g. Badi Maa)"
              className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-white/15 border border-white/20 text-white placeholder:text-emerald-100/60 focus:outline-none focus:bg-white/20 focus:border-amber-300"
            />
          </div>

          <Link
            href={`/onboarding?chain=${encodeURIComponent(steps.join(','))}`}
            className="w-full text-center py-3 px-4 rounded-full bg-amber-400 text-stone-950 font-bold text-xs hover:bg-amber-300 shadow-md transition-colors"
          >
            Add This Relative to Your Tree →
          </Link>
        </div>
      </div>
    </div>
  );
}
