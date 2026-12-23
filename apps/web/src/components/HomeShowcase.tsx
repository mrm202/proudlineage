'use client';

import React from 'react';
import Link from 'next/link';
import { HeroTreePreview, type ShowcaseEdition } from '@/components/HeroTreePreview';
import { HomeVaultHub } from '@/components/HomeVaultHub';
import { IndianHeritageHub } from '@/components/IndianHeritageHub';
import { KinshipCalculator } from '@/components/KinshipCalculator';
import { CASTE_GOTRA_QNA } from '@/lib/casteGotraQna';
import { GOTRA_DIRECTORY, HERITAGE_LUMINARIES, INDIAN_COMMUNITIES } from '@/lib/indianHeritageData';
import { INDIAN_SURNAMES } from '@/lib/indianSurnamesData';
import { KINSHIP_GUIDES } from '@/lib/kinshipGuides';
import {
  ArrowUpRight,
  BookOpen,
  GitBranch,
  Globe,
  Mic,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const GLOBAL_WORKFLOWS = [
  {
    icon: GitBranch,
    accent: 'bg-emerald-100 text-emerald-900',
    title: 'Canopy & 5-Generation Fan Charts',
    body: 'Tap any relative to pivot perspective. Twin birth order, blended branches, and adoptive ties render clearly in canopies and radial fan charts.',
  },
  {
    icon: Mic,
    accent: 'bg-rose-100 text-rose-900',
    title: 'Zero-Login Weekly Elder Prompts',
    body: 'Record grandparents in one tap with no app download or login — extracted life stories stay linked directly to exact audio timestamps.',
  },
  {
    icon: ShieldCheck,
    accent: 'bg-amber-100 text-amber-900',
    title: 'Pro Diagnostics, Keepsake Books & GEDCOM 7.0',
    body: 'Concurrent edits resolve safely through Review Queue, print linen QR Keepsake Books, and export unrestricted GEDCOM 7.0 archives anytime.',
  },
];

export function HomeShowcase({ initialEdition = 'global' }: { initialEdition?: ShowcaseEdition }) {
  const isIndia = initialEdition === 'india';

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 lg:py-16 space-y-20">
      {/* Hero Section */}
      <section className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-6">
          <div
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold ${
              isIndia
                ? 'bg-amber-100/80 border-amber-200 text-amber-950'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            {isIndia ? <Sparkles className="w-3.5 h-3.5 text-amber-600" /> : <Globe className="w-3.5 h-3.5 text-emerald-700" />}
            {isIndia
              ? 'India & NRI Diaspora Edition • Built for Indian Families'
              : 'Private Multi-Generational Heritage Platform'}
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-extrabold text-stone-900 leading-[1.08] tracking-tight">
            {isIndia ? (
              <>
                Your Caste, Gotra,{' '}
                <span className="text-emerald-800">Ancestral History &amp; Luminaries</span> — kept forever.
              </>
            ) : (
              <>
                Connect every generation,{' '}
                <span className="text-emerald-800">hear every story</span>, keep every bond.
              </>
            )}
          </h1>

          <p className="text-base text-stone-600 leading-relaxed max-w-xl">
            {isIndia ? (
              <>
                Personalize <span className="font-semibold text-stone-900">My Surname, My Cast &amp; My Gotra</span>, search India&apos;s 74,000+ surnames ({INDIAN_SURNAMES.length} core guides + pattern analyzer) &amp; 5,000+ Casts/Jatis ({INDIAN_COMMUNITIES.length} core communities + Jati resolver), {GOTRA_DIRECTORY.length} Rishi Gotras &amp; Pravaras, {CASTE_GOTRA_QNA.length} Q&amp;As, My History, {HERITAGE_LUMINARIES.length} Great People, and 7-language kinship ties.
              </>
            ) : (
              <>
                Build living family trees together across borders — explore interactive 5-generation Fan Charts, prompt grandparents for one-tap voice memories without logins, and print archival QR Keepsake Books with zero ads.
              </>
            )}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {isIndia ? (
              <>
                <a
                  href="#heritage-studio"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-emerald-800 text-white text-sm font-bold hover:bg-emerald-900 shadow-md shadow-emerald-900/15 transition-all hover:-translate-y-0.5"
                >
                  <BookOpen className="w-4 h-4 text-amber-300" />
                  Explore Caste &amp; Gotra Encyclopedia
                </a>
                <Link
                  href="/onboarding"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-stone-300 bg-white text-stone-800 text-sm font-semibold hover:border-emerald-700 hover:text-emerald-900 transition-colors"
                >
                  Build Your Family Tree
                  <ArrowUpRight className="w-4 h-4 text-emerald-700" />
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/onboarding"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-emerald-800 text-white text-sm font-bold hover:bg-emerald-900 shadow-md shadow-emerald-900/15 transition-all hover:-translate-y-0.5"
                >
                  Build Your Family Tree
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/search"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-stone-300 bg-white text-stone-800 text-sm font-semibold hover:border-emerald-700 hover:text-emerald-900 transition-colors"
                >
                  <Search className="w-4 h-4 text-emerald-700" />
                  Find Relatives
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="lg:col-span-6">
          <HeroTreePreview edition={initialEdition} />
        </div>
      </section>

      {/* Signed-in user's Family Vaults (hidden cleanly when logged out) */}
      <HomeVaultHub />

      {isIndia ? (
        <>
          {/* Flagship Centerpiece: Caste, Gotra & Lineage Encyclopedia */}
          <IndianHeritageHub />

          {/* Interactive Indian Kinship Explorer */}
          <KinshipCalculator />

          {/* Crawl-Friendly Regional Kinship Guides Hub */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-stone-900">Popular Indian Kinship Guides</h2>
                <p className="text-xs text-stone-500">Compare paternal, maternal, and in-law terms across 7 regional languages.</p>
              </div>
              <Link href="/kinship" className="text-xs font-bold text-emerald-800 hover:underline">
                Explore all {KINSHIP_GUIDES.length} guides →
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {KINSHIP_GUIDES.slice(0, 8).map((guide) => (
                <Link
                  key={guide.slug}
                  href={`/kinship/${guide.slug}`}
                  className="rounded-2xl border border-stone-200/80 bg-white px-4 py-3 text-xs font-semibold text-stone-800 hover:border-emerald-700 hover:text-emerald-900 transition-colors flex items-center justify-between gap-2"
                >
                  <span className="truncate">{guide.title}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                </Link>
              ))}
            </div>
          </section>
        </>
      ) : (
        <section className="space-y-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <Globe className="w-4 h-4 text-emerald-700" /> Global Family Heritage Suite
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 mt-1">
              Everything families worldwide need to preserve their legacy
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {GLOBAL_WORKFLOWS.map((wf) => {
              const Icon = wf.icon;
              return (
                <div
                  key={wf.title}
                  className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-xs hover:shadow-md transition-all space-y-3"
                >
                  <div className={`h-10 w-10 rounded-2xl ${wf.accent} flex items-center justify-center`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-stone-900">{wf.title}</h3>
                  <p className="text-sm text-stone-600 leading-relaxed">{wf.body}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Transparent Household Plans */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-emerald-800">Simple Family Plans</div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 mt-1">
              Free to start, built to last generations
            </h2>
          </div>
          <span className="text-xs font-medium text-stone-500">Zero ads. Your memories are never sold.</span>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-xs flex flex-col justify-between">
            <div className="space-y-3">
              <span className="inline-block px-3 py-1 rounded-full bg-stone-100 text-stone-700 text-xs font-bold">
                Free Core
              </span>
              <div className="text-3xl font-extrabold text-stone-900">{isIndia ? '₹0 / $0' : '$0'}</div>
              <ul className="text-sm text-stone-600 space-y-2.5 pt-3 border-t border-stone-100">
                <li>Up to 75 family members</li>
                <li>{isIndia ? 'Full 7-Language Kinship Engine' : 'Canopy & Fan Chart tree explorer'}</li>
                <li>Up to 5 private family invitations</li>
                <li>Unrestricted GEDCOM 7.0 export</li>
              </ul>
            </div>
            <Link
              href="/onboarding"
              className="mt-6 block text-center py-2.5 rounded-full border border-stone-300 text-xs font-bold text-stone-800 hover:border-emerald-700 hover:text-emerald-900 transition-colors"
            >
              Start Free Tree
            </Link>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-emerald-900 to-teal-900 text-white p-6 shadow-lg flex flex-col justify-between">
            <div className="space-y-3">
              <span className="inline-block px-3 py-1 rounded-full bg-amber-400 text-stone-950 text-xs font-bold">
                Household Vault
              </span>
              <div className="text-3xl font-extrabold">
                {isIndia ? '₹1,999/yr IN • $89/yr NRI' : '$89 / year'}
              </div>
              <ul className="text-sm text-emerald-50/90 space-y-2.5 pt-3 border-t border-white/15">
                <li>Up to 6 active family editors + unlimited viewers</li>
                <li>Unlimited tree + 50 GB private audio/photo vault</li>
                <li>Branch privacy controls &amp; vault successor</li>
                <li>Starter 60–120 min/yr AI story extraction</li>
              </ul>
            </div>
            <Link
              href="/onboarding"
              className="mt-6 block text-center py-2.5 rounded-full bg-amber-400 text-stone-950 text-xs font-bold hover:bg-amber-300 transition-colors"
            >
              Create Household Vault
            </Link>
          </div>

          <div className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-xs flex flex-col justify-between">
            <div className="space-y-3">
              <span className="inline-block px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
                Keepsakes, Voice &amp; Gifting
              </span>
              <div className="text-3xl font-extrabold text-stone-900">
                {isIndia ? '₹299+ IN • $9.99+ GL' : 'From $9.99'}
              </div>
              <ul className="text-sm text-stone-600 space-y-2.5 pt-3 border-t border-stone-100">
                <li>{isIndia ? '120-min Voice-to-Tree AI packs (₹299 / $9.99)' : '120-min Voice-to-Tree AI packs ($9.99)'}</li>
                <li>{isIndia ? 'Hardcover Linen Family Books (₹1,499 / $49)' : 'Hardcover Linen Keepsake Books ($49)'}</li>
                <li>+250 GB archival photo &amp; audio storage</li>
                <li>1-Year Gift Vouchers for parents &amp; elders</li>
              </ul>
            </div>
            <Link
              href="/onboarding"
              className="mt-6 block text-center py-2.5 rounded-full border border-stone-300 text-xs font-bold text-stone-800 hover:border-emerald-700 hover:text-emerald-900 transition-colors"
            >
              Gift or Order Keepsake
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
