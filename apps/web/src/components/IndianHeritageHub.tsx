'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  analyzeIndianCaste,
  GOTRA_DIRECTORY,
  GOTRA_GK_TOPICS,
  GOTRA_QUIZ_QUESTIONS,
  HERITAGE_LUMINARIES,
  INDIAN_COMMUNITIES,
} from '@/lib/indianHeritageData';
import { CASTE_GOTRA_QNA, QNA_CATEGORIES } from '@/lib/casteGotraQna';
import { apiFetch } from '@/lib/api';
import { analyzeIndianSurname, INDIAN_SURNAMES, SURNAME_REGIONS } from '@/lib/indianSurnamesData';
import {
  Award,
  BookMarked,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Download,
  ExternalLink,
  HelpCircle,
  History,
  Plus,
  ScrollText,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';

interface IndexedSurnameItem {
  id: string;
  surname: string;
  sources: string[];
  regionHints: string[];
  summary: string;
  wikiUrl: string;
}

interface IndexedCastItem {
  id: string;
  name: string;
  groupTypes: string[];
  regionHints: string[];
  summary: string;
  wikiUrl: string;
}

interface PaginatedDirectoryResponse<T> {
  totalCatalog: number;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  items: T[];
}

type StudioTab = 'my-profile' | 'surnames' | 'casts' | 'gotra' | 'my-history' | 'gotra-gk' | 'qna' | 'great-people';

interface TimelineChapter {
  id: string;
  year: string;
  title: string;
  story: string;
}

interface MyHeritageProfile {
  mySurname: string;
  communityId: string;
  subCaste: string;
  gotraId: string;
  customGotra: string;
  maternalGotra: string;
  kuldevi: string;
  ancestralVillage: string;
  familyHistoryNotes: string;
  chapters: TimelineChapter[];
}

const STORAGE_KEY = 'pl_my_indian_heritage_v1';

const DEFAULT_PROFILE: MyHeritageProfile = {
  mySurname: '',
  communityId: 'brahmin',
  subCaste: '',
  gotraId: 'bharadwaj',
  customGotra: '',
  maternalGotra: 'Kashyap',
  kuldevi: '',
  ancestralVillage: '',
  familyHistoryNotes: '',
  chapters: [
    {
      id: 'sample-1',
      year: '1948',
      title: 'Grandparents’ family relocation (Sample — edit with yours)',
      story: 'Record how your elders moved across districts or states, kept regional recipes, and built their home.',
    },
  ],
};

const REGION_FILTERS = ['ALL', 'North & Central', 'West', 'South', 'East & Indigenous', 'Pan-Indian'] as const;
const RISHI_FILTERS = [
  'ALL',
  'Angirasa',
  'Bhrigu',
  'Kashyapa',
  'Vasishtha',
  'Vishwamitra',
  'Atri',
  'Agastya',
  'Vishwakarma',
  'Community Clans',
] as const;
const GK_CATEGORIES = ['ALL', 'Origins', 'Vedas & Pravaras', 'Regional Variations', 'Lineage Rules'] as const;

export function IndianHeritageHub() {
  const [tab, setTab] = useState<StudioTab>('my-profile');
  const [profile, setProfile] = useState<MyHeritageProfile>(DEFAULT_PROFILE);
  const [savedToast, setSavedToast] = useState(false);

  const [castSearch, setCastSearch] = useState('');
  const [castRegion, setCastRegion] = useState<string>('ALL');
  const [castLimit, setCastLimit] = useState(18);
  const [expandedCastId, setExpandedCastId] = useState<string | null>(null);

  const [gotraSearch, setGotraSearch] = useState('');
  const [gotraRootFilter, setGotraRootFilter] = useState<string>('ALL');

  // My History form state
  const [chapterYear, setChapterYear] = useState('');
  const [chapterTitle, setChapterTitle] = useState('');
  const [chapterStory, setChapterStory] = useState('');

  // Gotra GK filters & quiz state
  const [gkCategory, setGkCategory] = useState<string>('ALL');
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});

  // Surname encyclopedia state
  const [surnameSearch, setSurnameSearch] = useState('');
  const [surnameRegion, setSurnameRegion] = useState<string>('ALL');
  const [surnameLimit, setSurnameLimit] = useState(24);

  // Cast & Gotra 100+ Q&A state
  const [qnaSearch, setQnaSearch] = useState('');
  const [qnaCategory, setQnaCategory] = useState<string>('ALL');
  const [qnaLimit, setQnaLimit] = useState(25);
  const [openQnaIds, setOpenQnaIds] = useState<Record<string, boolean>>({
    'oh-1': true,
    'oh-2': true,
    'oh-3': true,
    'gq-1': true,
  });

  // Great People filters
  const [luminaryScope, setLuminaryScope] = useState<'my-match' | 'all'>('my-match');
  const [luminaryField, setLuminaryField] = useState<string>('ALL');
  const [luminarySearch, setLuminarySearch] = useState('');

  // Paginated Open Surname & Cast Directory state (backed by GET /v1/india/surnames & /v1/india/casts)
  const [surnameDirectory, setSurnameDirectory] = useState<PaginatedDirectoryResponse<IndexedSurnameItem> | null>(null);
  const [surnameDirPage, setSurnameDirPage] = useState(1);
  const [surnameDirFilter, setSurnameDirFilter] = useState<string>('ALL');
  const [surnameDirLoading, setSurnameDirLoading] = useState(false);
  const [surnameDirError, setSurnameDirError] = useState<string | null>(null);

  const [castDirectory, setCastDirectory] = useState<PaginatedDirectoryResponse<IndexedCastItem> | null>(null);
  const [castDirPage, setCastDirPage] = useState(1);
  const [castDirFilter, setCastDirFilter] = useState<string>('ALL');
  const [castDirLoading, setCastDirLoading] = useState(false);
  const [castDirError, setCastDirError] = useState<string | null>(null);

  useEffect(() => {
    setSurnameDirPage(1);
  }, [surnameSearch, surnameDirFilter]);

  useEffect(() => {
    setCastDirPage(1);
  }, [castSearch, castDirFilter]);

  useEffect(() => {
    let active = true;
    const delayMs = surnameSearch.trim() ? 220 : 0;
    const timer = window.setTimeout(async () => {
      setSurnameDirLoading(true);
      setSurnameDirError(null);
      try {
        const params = new URLSearchParams({
          q: surnameSearch.trim(),
          filter: surnameDirFilter,
          page: String(surnameDirPage),
          limit: '18',
        });
        const data = await apiFetch<PaginatedDirectoryResponse<IndexedSurnameItem>>(
          `/v1/india/surnames?${params.toString()}`,
        );
        if (active) setSurnameDirectory(data);
      } catch (err) {
        if (active) setSurnameDirError(err instanceof Error ? err.message : 'Unable to reach surname directory API.');
      } finally {
        if (active) setSurnameDirLoading(false);
      }
    }, delayMs);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [surnameSearch, surnameDirFilter, surnameDirPage]);

  useEffect(() => {
    let active = true;
    const delayMs = castSearch.trim() ? 220 : 0;
    const timer = window.setTimeout(async () => {
      setCastDirLoading(true);
      setCastDirError(null);
      try {
        const params = new URLSearchParams({
          q: castSearch.trim(),
          filter: castDirFilter,
          page: String(castDirPage),
          limit: '18',
        });
        const data = await apiFetch<PaginatedDirectoryResponse<IndexedCastItem>>(
          `/v1/india/casts?${params.toString()}`,
        );
        if (active) setCastDirectory(data);
      } catch (err) {
        if (active) setCastDirError(err instanceof Error ? err.message : 'Unable to reach casts directory API.');
      } finally {
        if (active) setCastDirLoading(false);
      }
    }, delayMs);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [castSearch, castDirFilter, castDirPage]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<MyHeritageProfile>;
        setProfile((prev) => ({
          ...prev,
          ...parsed,
          chapters: Array.isArray(parsed.chapters) ? parsed.chapters : prev.chapters,
        }));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const persistProfile = (next: MyHeritageProfile) => {
    setProfile(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSavedToast(true);
      window.setTimeout(() => setSavedToast(false), 1800);
    } catch {
      // ignore
    }
  };

  const selectedCommunity = useMemo(
    () => INDIAN_COMMUNITIES.find((c) => c.id === profile.communityId) ?? null,
    [profile.communityId],
  );

  const selectedGotra = useMemo(
    () => GOTRA_DIRECTORY.find((g) => g.id === profile.gotraId) ?? null,
    [profile.gotraId],
  );

  const filteredCommunities = useMemo(() => {
    const q = castSearch.trim().toLowerCase();
    return INDIAN_COMMUNITIES.filter((c) => {
      if (castRegion !== 'ALL' && c.regionGroup !== castRegion) return false;
      if (!q) return true;
      return [
        c.name,
        c.originHistory,
        c.traditionSummary,
        ...c.alternateNames,
        ...c.regions,
        ...c.commonSurnames,
        ...c.subDivisions,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [castSearch, castRegion]);

  const filteredGotras = useMemo(() => {
    const q = gotraSearch.trim().toLowerCase();
    return GOTRA_DIRECTORY.filter((g) => {
      if (gotraRootFilter !== 'ALL' && g.rootRishiGroup !== gotraRootFilter) return false;
      if (!q) return true;
      return [
        g.name,
        g.rishiFounder,
        g.rootRishiGroup,
        g.traditionLine,
        g.kalpaSutra,
        g.vedaShakha,
        ...g.pravaraSages,
        ...g.sampleSurnames,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [gotraSearch, gotraRootFilter]);

  const filteredGkTopics = useMemo(() => {
    if (gkCategory === 'ALL') return GOTRA_GK_TOPICS;
    return GOTRA_GK_TOPICS.filter((t) => t.category === gkCategory);
  }, [gkCategory]);

  const quizScore = useMemo(() => {
    return GOTRA_QUIZ_QUESTIONS.reduce((acc, q, idx) => (quizAnswers[idx] === q.answerIndex ? acc + 1 : acc), 0);
  }, [quizAnswers]);

  const myMatchedLuminaries = useMemo(() => {
    return HERITAGE_LUMINARIES.filter(
      (item) =>
        (profile.communityId && item.communityIds.includes(profile.communityId)) ||
        (profile.gotraId && item.gotraIds.includes(profile.gotraId)),
    );
  }, [profile.communityId, profile.gotraId]);

  const visibleLuminaries = useMemo(() => {
    const base = luminaryScope === 'my-match' ? myMatchedLuminaries : HERITAGE_LUMINARIES;
    return base.filter((item) => {
      if (luminaryField !== 'ALL' && item.field !== luminaryField) return false;
      const q = luminarySearch.trim().toLowerCase();
      if (!q) return true;
      return [item.name, item.tagline, item.contribution, item.era].join(' ').toLowerCase().includes(q);
    });
  }, [luminaryScope, myMatchedLuminaries, luminaryField, luminarySearch]);

  const addChapter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chapterTitle.trim()) return;
    const entry: TimelineChapter = {
      id: `ch-${Date.now()}`,
      year: chapterYear.trim() || 'Family Era',
      title: chapterTitle.trim(),
      story: chapterStory.trim(),
    };
    persistProfile({
      ...profile,
      chapters: [entry, ...profile.chapters],
    });
    setChapterYear('');
    setChapterTitle('');
    setChapterStory('');
  };

  const removeChapter = (id: string) => {
    persistProfile({
      ...profile,
      chapters: profile.chapters.filter((ch) => ch.id !== id),
    });
  };

  const downloadChronicle = () => {
    const lines = [
      'PROUDLINEAGE — MY INDIAN HERITAGE & HISTORY CHRONICLE',
      '======================================================',
      `My Surname: ${profile.mySurname || 'Not set'}`,
      `My Cast / Community: ${selectedCommunity?.name ?? 'Custom'}${profile.subCaste ? ` (${profile.subCaste})` : ''}`,
      `My Gotra: ${selectedGotra?.name ?? (profile.customGotra || 'Not set')}`,
      `Pravara Sages: ${selectedGotra ? selectedGotra.pravaraSages.join(', ') : '—'}`,
      `Veda & Kalpa Sutra: ${selectedGotra ? `${selectedGotra.vedaShakha} · ${selectedGotra.kalpaSutra}` : '—'}`,
      `Mother's / Maternal Gotra: ${profile.maternalGotra || 'Not set'}`,
      `Kuldevi / Kuldevta: ${profile.kuldevi || 'Not set'}`,
      `Ancestral Village (Pind / Gram): ${profile.ancestralVillage || 'Not set'}`,
      '',
      'ORIGIN STORY & FAMILY NOTES:',
      profile.familyHistoryNotes || 'No family overview added yet.',
      '',
      'FAMILY TIMELINE CHAPTERS:',
      ...profile.chapters.map((ch) => `- [${ch.year}] ${ch.title}${ch.story ? `\n  ${ch.story}` : ''}`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'my-indian-family-history.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const indexedSurnameCount = surnameDirectory?.totalCatalog ?? INDIAN_SURNAMES.length;
  const indexedCastCount = castDirectory?.totalCatalog ?? INDIAN_COMMUNITIES.length;

  const TABS: Array<{ id: StudioTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'my-profile', label: 'My Cast & My Gotra', icon: UserCheck },
    {
      id: 'surnames',
      label: surnameDirectory ? `Surnames (${surnameDirectory.totalCatalog.toLocaleString()})` : `Surnames (${INDIAN_SURNAMES.length}+ · 74k)`,
      icon: BookMarked,
    },
    {
      id: 'casts',
      label: castDirectory ? `Casts (${castDirectory.totalCatalog.toLocaleString()})` : `Casts (${INDIAN_COMMUNITIES.length}+ · 5k)`,
      icon: Users,
    },
    { id: 'gotra', label: `Gotra (${GOTRA_DIRECTORY.length})`, icon: Compass },
    { id: 'my-history', label: 'My History', icon: History },
    { id: 'gotra-gk', label: 'Gotra GK', icon: BookOpen },
    { id: 'qna', label: `Q&A (${CASTE_GOTRA_QNA.length})`, icon: HelpCircle },
    { id: 'great-people', label: `Great People (${HERITAGE_LUMINARIES.length})`, icon: Award },
  ];

  const matchedMySurnameEntry = useMemo(() => {
    const q = (profile.mySurname ?? '').trim().toLowerCase();
    if (q.length < 2) return null;
    return INDIAN_SURNAMES.find((item) => item.surname.toLowerCase().includes(q)) ?? null;
  }, [profile.mySurname]);

  const mySurnameTrimmed = (profile.mySurname ?? '').trim();
  const surnameAnalysis = useMemo(() => analyzeIndianSurname(surnameSearch), [surnameSearch]);
  const casteAnalysis = useMemo(() => analyzeIndianCaste(castSearch), [castSearch]);

  const filteredSurnames = useMemo(() => {
    const q = surnameSearch.trim().toLowerCase();
    return INDIAN_SURNAMES.filter((s) => {
      if (surnameRegion !== 'ALL' && s.region !== surnameRegion) return false;
      if (!q) return true;
      return [
        s.surname,
        s.nativeScript ?? '',
        s.meaningAndEtymology,
        s.gotraInfo,
        s.heritageHighlights,
        ...s.associatedCasts,
        ...s.statesAndRegions,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [surnameSearch, surnameRegion]);

  const visibleCommunities = useMemo(() => {
    if (castSearch.trim() || castRegion !== 'ALL') return filteredCommunities;
    return filteredCommunities.slice(0, castLimit);
  }, [filteredCommunities, castSearch, castRegion, castLimit]);

  const visibleSurnames = useMemo(() => {
    if (surnameSearch.trim() || surnameRegion !== 'ALL') return filteredSurnames;
    return filteredSurnames.slice(0, surnameLimit);
  }, [filteredSurnames, surnameSearch, surnameRegion, surnameLimit]);

  const filteredQna = useMemo(() => {
    const q = qnaSearch.trim().toLowerCase();
    return CASTE_GOTRA_QNA.filter((item) => {
      if (qnaCategory !== 'ALL' && item.category !== qnaCategory) return false;
      if (!q) return true;
      return `${item.question} ${item.answer} ${item.category}`.toLowerCase().includes(q);
    });
  }, [qnaSearch, qnaCategory]);

  const visibleQna = useMemo(() => {
    if (qnaSearch.trim() || qnaCategory !== 'ALL') return filteredQna;
    return filteredQna.slice(0, qnaLimit);
  }, [filteredQna, qnaSearch, qnaCategory, qnaLimit]);

  const toggleQna = (id: string) => {
    setOpenQnaIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAllVisibleQna = () => {
    const next: Record<string, boolean> = { ...openQnaIds };
    visibleQna.forEach((item) => {
      next[item.id] = true;
    });
    setOpenQnaIds(next);
  };

  return (
    <section
      id="heritage-studio"
      className="rounded-3xl border-2 border-amber-300/90 bg-white shadow-[0_24px_60px_-15px_rgba(6,95,70,0.18)] overflow-hidden scroll-mt-24"
    >
      {/* Flagship Studio Hero Header */}
      <div className="px-6 sm:px-8 py-6 bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 text-white space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-stone-950 text-[11px] font-extrabold tracking-wide uppercase">
              <Sparkles className="w-3.5 h-3.5" /> Caste, Gotra &amp; Lineage Encyclopedia
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Preserve your Cast, Gotra, Ancestral History &amp; Notable Luminaries
            </h2>
            <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
              Personalize My Surname, My Cast &amp; My Gotra — explore {indexedSurnameCount.toLocaleString()} indexed surnames ({INDIAN_SURNAMES.length} curated guides + 74,000+ pattern analyzer), {indexedCastCount.toLocaleString()} indexed Casts/Tribes/Clans ({INDIAN_COMMUNITIES.length} curated guides + 5,000+ Jati resolver), {GOTRA_DIRECTORY.length} Gotras, {CASTE_GOTRA_QNA.length} Q&amp;As, My History, and {HERITAGE_LUMINARIES.length} Great People.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {savedToast && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-400 text-stone-950 text-xs font-extrabold">
                <Check className="w-3.5 h-3.5" /> Saved
              </span>
            )}
            <button
              type="button"
              onClick={() => setTab('surnames')}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-amber-100 cursor-pointer transition-colors"
            >
              {indexedSurnameCount.toLocaleString()} Surnames
            </button>
            <button
              type="button"
              onClick={() => setTab('casts')}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-amber-100 cursor-pointer transition-colors"
            >
              {indexedCastCount.toLocaleString()} Casts &amp; Tribes
            </button>
            <button
              type="button"
              onClick={() => setTab('gotra')}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-amber-100 cursor-pointer transition-colors"
            >
              {GOTRA_DIRECTORY.length} Gotras
            </button>
            <button
              type="button"
              onClick={() => setTab('qna')}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-amber-100 cursor-pointer transition-colors"
            >
              {CASTE_GOTRA_QNA.length} Q&amp;As
            </button>
            <button
              type="button"
              onClick={() => setTab('great-people')}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-amber-100 cursor-pointer transition-colors"
            >
              {HERITAGE_LUMINARIES.length} Luminaries
            </button>
          </div>
        </div>
      </div>

      {/* Prominent 8-Tab Studio Bar */}
      <div
        role="tablist"
        aria-label="Indian Heritage Studio Tabs"
        className="px-6 sm:px-8 py-3 bg-amber-50/70 border-b border-amber-200/70 flex flex-wrap gap-1.5"
      >
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                active
                  ? 'bg-emerald-800 text-white shadow-md ring-2 ring-emerald-800/20'
                  : 'bg-white border border-stone-200/80 text-stone-700 hover:border-amber-400 hover:bg-amber-50 hover:text-stone-950'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="p-6">
        {tab === 'my-profile' && (
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 space-y-4">
              <h3 className="text-base font-bold text-stone-900">Set My Cast &amp; My Gotra</h3>

              <div className="grid sm:grid-cols-2 gap-3">
                <label className="space-y-1 text-xs font-semibold text-stone-700 sm:col-span-2">
                  <span>My Surname (Auto-looks up Etymology, Casts &amp; Gotras)</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      value={profile.mySurname ?? ''}
                      onChange={(e) => persistProfile({ ...profile, mySurname: e.target.value })}
                      placeholder="Type your surname (e.g. Sharma, Patel, Reddy, Chatterjee, Sandhu, Deshmukh)..."
                      className="flex-1 min-w-[220px] px-3 py-2.5 rounded-xl border border-stone-200 bg-[#fdfbf7] text-sm text-stone-900 focus:outline-none focus:border-emerald-700"
                    />
                    {(matchedMySurnameEntry || mySurnameTrimmed.length >= 2) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSurnameRegion('ALL');
                          setSurnameSearch(mySurnameTrimmed);
                          setTab('surnames');
                        }}
                        className="px-3.5 py-2.5 rounded-xl bg-amber-100 text-amber-950 text-xs font-bold hover:bg-amber-200 cursor-pointer shrink-0"
                      >
                        {matchedMySurnameEntry
                          ? `View “${matchedMySurnameEntry.surname}” Info →`
                          : `Analyze “${mySurnameTrimmed}” Roots →`}
                      </button>
                    )}
                  </div>
                </label>

                <label className="space-y-1 text-xs font-semibold text-stone-700">
                  <span>My Cast / Community</span>
                  <select
                    value={profile.communityId}
                    onChange={(e) => persistProfile({ ...profile, communityId: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200 bg-[#fdfbf7] text-sm text-stone-900 focus:outline-none focus:border-emerald-700"
                  >
                    {INDIAN_COMMUNITIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-semibold text-stone-700">
                  <span>Sub-Cast / Biradari / Khap / Shakha</span>
                  <input
                    value={profile.subCaste}
                    onChange={(e) => persistProfile({ ...profile, subCaste: e.target.value })}
                    placeholder="e.g. Kanyakubja, Sisodia, Srivastava..."
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200 bg-[#fdfbf7] text-sm text-stone-900 focus:outline-none focus:border-emerald-700"
                  />
                </label>

                <label className="space-y-1 text-xs font-semibold text-stone-700">
                  <span>My Gotra</span>
                  <select
                    value={profile.gotraId}
                    onChange={(e) => persistProfile({ ...profile, gotraId: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200 bg-[#fdfbf7] text-sm text-stone-900 focus:outline-none focus:border-emerald-700"
                  >
                    {GOTRA_DIRECTORY.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-semibold text-stone-700">
                  <span>Custom / Specific Clan Gotra</span>
                  <input
                    value={profile.customGotra}
                    onChange={(e) => persistProfile({ ...profile, customGotra: e.target.value })}
                    placeholder="e.g. Bansal, Sandhu, Bhosale, Haritasa..."
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200 bg-[#fdfbf7] text-sm text-stone-900 focus:outline-none focus:border-emerald-700"
                  />
                </label>

                <label className="space-y-1 text-xs font-semibold text-stone-700">
                  <span>Mother&apos;s / Nani&apos;s Gotra (Optional)</span>
                  <input
                    value={profile.maternalGotra}
                    onChange={(e) => persistProfile({ ...profile, maternalGotra: e.target.value })}
                    placeholder="e.g. Kashyap"
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200 bg-[#fdfbf7] text-sm text-stone-900 focus:outline-none focus:border-emerald-700"
                  />
                </label>

                <label className="space-y-1 text-xs font-semibold text-stone-700">
                  <span>Kuldevi / Kuldevta</span>
                  <input
                    value={profile.kuldevi}
                    onChange={(e) => persistProfile({ ...profile, kuldevi: e.target.value })}
                    placeholder="e.g. Vindhyavasini, Sachiyay Mata, Tulja Bhavani..."
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200 bg-[#fdfbf7] text-sm text-stone-900 focus:outline-none focus:border-emerald-700"
                  />
                </label>

                <label className="space-y-1 text-xs font-semibold text-stone-700 sm:col-span-2">
                  <span>Ancestral Village / Pind / Gram / Intiperu / Tharavad</span>
                  <input
                    value={profile.ancestralVillage}
                    onChange={(e) => persistProfile({ ...profile, ancestralVillage: e.target.value })}
                    placeholder="e.g. Unnao, Agroha, Osian, Dharmaj, Kumbakonam..."
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200 bg-[#fdfbf7] text-sm text-stone-900 focus:outline-none focus:border-emerald-700"
                  />
                </label>
              </div>
            </div>

            {/* Live Lineage Card & Match Preview */}
            <div className="lg:col-span-6 space-y-4">
              <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/70 to-amber-50/60 p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-emerald-800 uppercase tracking-wider">My Heritage Summary</div>
                    <div className="text-lg font-extrabold text-stone-900 mt-0.5">
                      {selectedCommunity?.name}
                      {profile.subCaste ? ` · ${profile.subCaste}` : ''}
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-950 text-xs font-bold shrink-0">
                    Gotra: {profile.customGotra.trim() || selectedGotra?.name || 'Custom'}
                  </span>
                </div>

                {selectedCommunity && (
                  <div className="rounded-xl bg-white/85 border border-stone-200/80 p-3 text-xs text-stone-700 space-y-1">
                    <div>
                      <strong className="text-stone-900">Community Roots:</strong> {selectedCommunity.originHistory}
                    </div>
                    <div className="text-[11px] text-stone-600">{selectedCommunity.kuldeviAndEmblems}</div>
                  </div>
                )}

                {selectedGotra && (
                  <div className="rounded-xl bg-white/90 border border-stone-200/80 p-3.5 text-xs space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <strong className="text-stone-900">Rishi Founder:</strong> {selectedGotra.rishiFounder}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-bold">
                        {selectedGotra.pravaraType}
                      </span>
                    </div>
                    <div>
                      <strong className="text-stone-900">Pravara Sages:</strong> {selectedGotra.pravaraSages.join(' • ')}
                    </div>
                    <div>
                      <strong className="text-stone-900">Veda &amp; Sutra:</strong> {selectedGotra.vedaShakha} ·{' '}
                      {selectedGotra.kalpaSutra}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-xs font-semibold text-stone-700">
                    Found <strong>{myMatchedLuminaries.length}</strong> notable figures matching your Cast or Gotra
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setLuminaryScope('my-match');
                        setTab('great-people');
                      }}
                      className="px-3.5 py-1.5 rounded-full bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900 cursor-pointer"
                    >
                      View Great People →
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('my-history')}
                      className="px-3.5 py-1.5 rounded-full border border-stone-300 bg-white text-stone-800 text-xs font-semibold hover:border-emerald-700 cursor-pointer"
                    >
                      Edit My History
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'surnames' && (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-stone-900">
                  74,000+ Indian Surnames Explorer &amp; Pattern Analyzer ({filteredSurnames.length} of {INDIAN_SURNAMES.length} core guides shown)
                </h3>
                <p className="text-xs text-stone-500">
                  Anthropological Survey of India records 74,000+ village, Intiperu, Tharavad, and clan surnames. Browse {INDIAN_SURNAMES.length} core surname guides or type ANY Indian surname below for live etymology &amp; Gotra rules.
                </p>
              </div>
              <div className="relative w-full md:w-80 shrink-0">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={surnameSearch}
                  onChange={(e) => setSurnameSearch(e.target.value)}
                  placeholder="Type ANY of India’s 74,000+ surnames..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 bg-[#fdfbf7] text-xs text-stone-900 focus:outline-none focus:border-emerald-700"
                />
              </div>
            </div>

            {/* Quick Pattern Test Pills */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="font-semibold text-stone-500 mr-1">Try local suffix patterns:</span>
              {['Dharmajkar', 'Barodawala', 'Lalwani', 'Guntupalli', 'Kizhakkethil', 'Kulkarni'].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setSurnameRegion('ALL');
                    setSurnameSearch(sample);
                  }}
                  className="px-2.5 py-0.5 rounded-full border border-stone-200 bg-white text-stone-700 hover:border-emerald-700 cursor-pointer font-medium"
                >
                  {sample}
                </button>
              ))}
            </div>

            {/* Live Pattern & Root Analyzer for ANY of India's 74,000+ surnames */}
            {surnameAnalysis && (
              <div className="rounded-2xl border-2 border-emerald-700/30 bg-gradient-to-r from-emerald-50/80 via-white to-amber-50/70 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-800 text-white text-[10px] font-bold uppercase tracking-wide">
                      Live 74,000+ Pattern Analysis
                    </span>
                    <span className="text-sm font-extrabold text-stone-900">
                      “{surnameAnalysis.query}”
                    </span>
                    <span className="text-xs font-semibold text-amber-800">· {surnameAnalysis.regionHint}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      persistProfile({ ...profile, mySurname: surnameAnalysis.query });
                      setTab('my-profile');
                    }}
                    className="px-3 py-1 rounded-full bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 cursor-pointer"
                  >
                    Save “{surnameAnalysis.query}” as My Surname →
                  </button>
                </div>
                <div className="text-xs font-bold text-emerald-950">{surnameAnalysis.matchedRule}</div>
                <div className="text-xs text-stone-700">
                  <strong>Linguistic &amp; Geographic Origin:</strong> {surnameAnalysis.likelyOrigin}
                </div>
                <div className="text-xs text-stone-700">
                  <strong>How Cast &amp; Gotra Work:</strong> {surnameAnalysis.castAndGotraRule}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSurnameRegion('ALL')}
                className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                  surnameRegion === 'ALL' ? 'bg-emerald-800 text-white' : 'bg-stone-100 text-stone-600'
                }`}
              >
                All Regions ({INDIAN_SURNAMES.length})
              </button>
              {SURNAME_REGIONS.map((reg) => {
                const count = INDIAN_SURNAMES.filter((s) => s.region === reg).length;
                return (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => setSurnameRegion(reg)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                      surnameRegion === reg
                        ? 'bg-emerald-800 text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200/70'
                    }`}
                  >
                    {reg} ({count})
                  </button>
                );
              })}
            </div>

            {visibleSurnames.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-300 p-6 text-center text-xs text-stone-500">
                No surnames matched that search. Try clearing the filter or typing the main surname stem (e.g. Sharma, Patel, Reddy, Kulkarni).
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {visibleSurnames.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-2xl border border-stone-200/80 bg-[#fdfbf7] p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-block px-2 py-0.5 rounded-full bg-amber-100 text-amber-950 text-[10px] font-bold mb-1">
                            {entry.region}
                          </span>
                          <h4 className="text-sm font-extrabold text-stone-900">
                            {entry.surname}{' '}
                            {entry.nativeScript && (
                              <span className="font-normal text-xs text-stone-500">({entry.nativeScript})</span>
                            )}
                          </h4>
                        </div>
                      </div>

                      <div className="text-xs text-stone-700 leading-relaxed">
                        <strong className="text-stone-900">Meaning &amp; Root:</strong> {entry.meaningAndEtymology}
                      </div>

                      <div className="text-[11px] text-stone-700">
                        <strong className="text-stone-900">Casts / Communities:</strong>{' '}
                        {entry.associatedCasts.join(' • ')}
                      </div>

                      <div className="text-[11px] text-stone-700">
                        <strong className="text-stone-900">Gotra &amp; Lineage:</strong> {entry.gotraInfo}
                      </div>

                      <div className="text-[11px] text-stone-600">
                        <strong className="text-stone-800">Regions:</strong> {entry.statesAndRegions.join(', ')}
                      </div>

                      <div className="text-[11px] text-stone-500 italic">{entry.heritageHighlights}</div>
                    </div>

                    <div className="pt-2 border-t border-stone-200/70 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          persistProfile({
                            ...profile,
                            mySurname: entry.surname.split(' ')[0],
                            communityId: entry.communityIds[0] ?? profile.communityId,
                            gotraId: entry.associatedGotraIds[0] ?? profile.gotraId,
                          });
                          setTab('my-profile');
                        }}
                        className="text-xs font-bold text-emerald-800 hover:underline cursor-pointer"
                      >
                        Apply to My Profile →
                      </button>

                      <div className="flex flex-wrap gap-1">
                        {entry.associatedGotraIds.slice(0, 2).map((gid) => {
                          const gObj = GOTRA_DIRECTORY.find((g) => g.id === gid);
                          if (!gObj) return null;
                          return (
                            <button
                              key={gid}
                              type="button"
                              onClick={() => {
                                setGotraRootFilter('ALL');
                                setGotraSearch(gObj.name.split(' ')[0]);
                                setTab('gotra');
                              }}
                              className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-950 text-[10px] font-bold hover:bg-amber-200 cursor-pointer"
                            >
                              {gObj.name.split(' (')[0]} Gotra
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!surnameSearch.trim() && surnameRegion === 'ALL' && surnameLimit < filteredSurnames.length && (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSurnameLimit((prev) => Math.min(prev + 24, filteredSurnames.length))}
                  className="px-5 py-2.5 rounded-full bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900 cursor-pointer"
                >
                  Show 24 More Curated ({visibleSurnames.length} of {filteredSurnames.length} shown)
                </button>
                <button
                  type="button"
                  onClick={() => setSurnameLimit(filteredSurnames.length)}
                  className="px-5 py-2.5 rounded-full border border-stone-300 bg-white text-stone-800 text-xs font-bold hover:border-emerald-700 cursor-pointer"
                >
                  Show All {filteredSurnames.length} Curated Guides
                </button>
              </div>
            )}

            {/* Paginated Wikipedia, Wiktionary & GitHub Open Surname Directory */}
            <div className="mt-6 pt-6 border-t border-stone-200 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm sm:text-base font-extrabold text-stone-900">
                    Open Indian Surname Directory — Wikipedia, Wiktionary &amp; GitHub (
                    {surnameDirectory
                      ? `${surnameDirectory.total.toLocaleString()} of ${surnameDirectory.totalCatalog.toLocaleString()} indexed`
                      : 'Loading directory...'}
                    )
                  </h4>
                  <p className="text-xs text-stone-500">
                    Live server-paginated index merging Wikipedia Surnames of Indian Origin, 11 regional Wiktionary registries, and GitHub&apos;s open 1,386-surname dataset.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'ALL', label: 'All Sources' },
                    { id: 'Wikipedia', label: 'Wikipedia' },
                    { id: 'Wiktionary', label: 'Wiktionary' },
                    { id: 'Open Surname CSV', label: 'GitHub CSV' },
                  ].map((src) => (
                    <button
                      key={src.id}
                      type="button"
                      onClick={() => setSurnameDirFilter(src.id)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                        surnameDirFilter === src.id
                          ? 'bg-emerald-800 text-white'
                          : 'bg-stone-100 text-stone-700 hover:bg-stone-200/70'
                      }`}
                    >
                      {src.label}
                    </button>
                  ))}
                </div>
              </div>

              {surnameDirError && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                  Open surname directory could not be loaded ({surnameDirError}). Curated guides and the 74,000+ Pattern Analyzer above remain available offline.
                </div>
              )}

              {surnameDirLoading && !surnameDirectory && (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div key={idx} className="h-32 rounded-2xl border border-stone-200/70 bg-stone-50 animate-pulse" />
                  ))}
                </div>
              )}

              {surnameDirectory && surnameDirectory.items.length === 0 && (
                <div className="rounded-2xl border border-dashed border-stone-300 p-6 text-center text-xs text-stone-500">
                  No indexed entries matched “{surnameSearch}” in this source filter. Try switching to All Sources or using the Live Pattern Analyzer above.
                </div>
              )}

              {surnameDirectory && surnameDirectory.items.length > 0 && (
                <>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {surnameDirectory.items.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-stone-200/80 bg-white p-4 flex flex-col justify-between gap-2.5 shadow-xs"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.sources.map((src) => (
                              <span
                                key={src}
                                className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 text-[10px] font-bold"
                              >
                                {src === 'Open Surname CSV (GitHub)' ? 'GitHub CSV' : src}
                              </span>
                            ))}
                            {item.regionHints.slice(0, 2).map((hint) => (
                              <span
                                key={hint}
                                className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[10px] font-semibold"
                              >
                                {hint}
                              </span>
                            ))}
                          </div>
                          <h5 className="text-sm font-extrabold text-stone-900">{item.surname}</h5>
                          <p className="text-xs text-stone-600 leading-relaxed line-clamp-4">
                            {item.summary ||
                              'Indexed from open South Asian surname registries. Click Analyze Pattern to inspect suffix etymology and regional Cast/Gotra conventions.'}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                persistProfile({ ...profile, mySurname: item.surname });
                                setTab('my-profile');
                              }}
                              className="font-bold text-emerald-800 hover:underline cursor-pointer"
                            >
                              Save Surname →
                            </button>
                            <button
                              type="button"
                              onClick={() => setSurnameSearch(item.surname)}
                              className="font-semibold text-amber-800 hover:underline cursor-pointer"
                            >
                              Analyze
                            </button>
                          </div>
                          {item.wikiUrl && (
                            <a
                              href={item.wikiUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-stone-500 hover:text-emerald-800 font-medium"
                            >
                              Source <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <span className="text-xs text-stone-500 font-medium">
                      Showing page {surnameDirectory.page} of {surnameDirectory.totalPages} ({surnameDirectory.total.toLocaleString()} matching surnames)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={surnameDirectory.page <= 1 || surnameDirLoading}
                        onClick={() => setSurnameDirPage((p) => Math.max(1, p - 1))}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-stone-300 bg-white text-xs font-bold text-stone-800 disabled:opacity-40 hover:border-emerald-700 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" /> Previous
                      </button>
                      <button
                        type="button"
                        disabled={surnameDirectory.page >= surnameDirectory.totalPages || surnameDirLoading}
                        onClick={() => setSurnameDirPage((p) => Math.min(surnameDirectory.totalPages, p + 1))}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-emerald-800 text-xs font-bold text-white disabled:opacity-40 hover:bg-emerald-900 cursor-pointer disabled:cursor-not-allowed"
                      >
                        Next <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {tab === 'casts' && (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-stone-900">
                  5,000+ Indian Casts, Jatis &amp; Communities Explorer ({filteredCommunities.length} of {INDIAN_COMMUNITIES.length} core communities shown)
                </h3>
                <p className="text-xs text-stone-500">
                  Anthropological Survey of India (People of India) documents 4,635+ communities &amp; 5,000+ localized Jatis. Browse {INDIAN_COMMUNITIES.length} curated guides or search ANY Jati/sub-caste below.
                </p>
              </div>
              <div className="relative w-full md:w-80 shrink-0">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={castSearch}
                  onChange={(e) => setCastSearch(e.target.value)}
                  placeholder="Type ANY of India’s 5,000+ Casts or Jatis..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 bg-[#fdfbf7] text-xs text-stone-900 focus:outline-none focus:border-emerald-700"
                />
              </div>
            </div>

            {/* Quick Sample Jati Pills */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="font-semibold text-stone-500 mr-1">Try regional Jatis &amp; sub-castes:</span>
              {['Deshastha', 'Komati', 'Padmashali', 'Kodava', 'Banjara', 'Koli', 'Dhangar', 'Agri', 'Lohana', 'Meena'].map(
                (sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => {
                      setCastRegion('ALL');
                      setCastSearch(sample);
                    }}
                    className="px-2.5 py-0.5 rounded-full border border-stone-200 bg-white text-stone-700 hover:border-emerald-700 cursor-pointer font-medium"
                  >
                    {sample}
                  </button>
                ),
              )}
            </div>

            {/* Live 5,000+ Jati & Community Classifier Card */}
            {casteAnalysis && (
              <div className="rounded-2xl border-2 border-amber-500/35 bg-gradient-to-r from-amber-50/80 via-white to-emerald-50/70 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-bold uppercase tracking-wide">
                      Live 5,000+ Jati &amp; Cast Resolver
                    </span>
                    <span className="text-sm font-extrabold text-stone-900">“{casteAnalysis.query}”</span>
                    <span className="text-xs font-semibold text-emerald-800">· {casteAnalysis.regionHint}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      persistProfile({ ...profile, subCaste: casteAnalysis.query });
                      setTab('my-profile');
                    }}
                    className="px-3 py-1 rounded-full bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900 cursor-pointer"
                  >
                    Save “{casteAnalysis.query}” as My Cast / Sub-Cast →
                  </button>
                </div>
                <div className="text-xs font-bold text-stone-900">{casteAnalysis.matchedCategory}</div>
                <div className="text-xs text-stone-700">
                  <strong>Community Heritage:</strong> {casteAnalysis.summary}
                </div>
                <div className="text-xs text-stone-700">
                  <strong>Gotra, Clan &amp; Marriage Lineage:</strong> {casteAnalysis.lineageAndGotraNotes}
                </div>
              </div>
            )}

            {/* Region Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              {REGION_FILTERS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setCastRegion(r)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                    castRegion === r
                      ? 'bg-emerald-800 text-white'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200/70'
                  }`}
                >
                  {r === 'ALL' ? `All Regions (${INDIAN_COMMUNITIES.length})` : r}
                </button>
              ))}
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleCommunities.map((c) => {
                const isMine = profile.communityId === c.id;
                const isExpanded = expandedCastId === c.id;
                return (
                  <div
                    key={c.id}
                    className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                      isMine ? 'border-emerald-700 bg-emerald-50/40' : 'border-stone-200/80 bg-[#fdfbf7]'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-block px-2 py-0.5 rounded-full bg-stone-200/70 text-stone-700 text-[10px] font-bold mb-1">
                            {c.regionGroup}
                          </span>
                          <h4 className="text-sm font-bold text-stone-900">{c.name}</h4>
                        </div>
                        {isMine && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-800 text-white text-[10px] font-bold shrink-0">
                            My Cast
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-stone-600 leading-relaxed">{c.traditionSummary}</p>
                      <div className="text-[11px] text-stone-600">
                        <strong className="text-stone-800">Origin History:</strong> {c.originHistory}
                      </div>
                      <div className="text-[11px] text-stone-600">
                        <strong className="text-stone-800">Regions:</strong> {c.regions.join(', ')}
                      </div>
                      <div className="text-[11px] text-stone-600">
                        <strong className="text-stone-800">Surnames:</strong> {c.commonSurnames.slice(0, 7).join(', ')}
                      </div>

                      {isExpanded && (
                        <div className="mt-2 pt-2 border-t border-stone-200/70 space-y-2 text-[11px]">
                          <div>
                            <strong className="text-stone-900">{c.subDivisionsLabel}:</strong>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {c.subDivisions.map((sub) => (
                                <span
                                  key={sub}
                                  className="px-2 py-0.5 rounded-full bg-white border border-stone-200 text-stone-700 text-[10px] font-medium"
                                >
                                  {sub}
                                </span>
                              ))}
                            </div>
                          </div>
                          <div className="text-stone-600">
                            <strong className="text-stone-900">Kuldevi &amp; Emblems:</strong> {c.kuldeviAndEmblems}
                          </div>
                          <div className="text-stone-600">
                            <strong className="text-stone-900">Lineage Custom:</strong> {c.heritageNotes}
                          </div>
                          {c.commonGotras.length > 0 && (
                            <div>
                              <strong className="text-stone-900">Explore Associated Gotras:</strong>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {c.commonGotras.map((gid) => {
                                  const gObj = GOTRA_DIRECTORY.find((item) => item.id === gid);
                                  if (!gObj) return null;
                                  return (
                                    <button
                                      key={gid}
                                      type="button"
                                      onClick={() => {
                                        setGotraRootFilter('ALL');
                                        setGotraSearch(gObj.name.split(' ')[0]);
                                        setTab('gotra');
                                      }}
                                      className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-950 text-[10px] font-bold hover:bg-amber-200 cursor-pointer"
                                    >
                                      {gObj.name.split(' (')[0]}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-stone-200/70 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setExpandedCastId(isExpanded ? null : c.id)}
                        className="text-[11px] font-bold text-stone-700 hover:text-emerald-900 cursor-pointer"
                      >
                        {isExpanded ? 'Hide Details ▲' : 'Full History & Clans ▼'}
                      </button>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            persistProfile({ ...profile, communityId: c.id });
                            setTab('my-profile');
                          }}
                          className="text-xs font-bold text-emerald-800 hover:underline cursor-pointer"
                        >
                          {isMine ? 'My Cast ✓' : 'Set My Cast'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            persistProfile({ ...profile, communityId: c.id });
                            setLuminaryScope('my-match');
                            setTab('great-people');
                          }}
                          className="text-[11px] font-semibold text-amber-800 hover:underline cursor-pointer"
                        >
                          Great People
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {!castSearch.trim() && castRegion === 'ALL' && castLimit < filteredCommunities.length && (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCastLimit((prev) => Math.min(prev + 18, filteredCommunities.length))}
                  className="px-5 py-2.5 rounded-full bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900 cursor-pointer"
                >
                  Show 18 More Curated ({visibleCommunities.length} of {filteredCommunities.length} shown)
                </button>
                <button
                  type="button"
                  onClick={() => setCastLimit(filteredCommunities.length)}
                  className="px-5 py-2.5 rounded-full border border-stone-300 bg-white text-stone-800 text-xs font-bold hover:border-emerald-700 cursor-pointer"
                >
                  Show All {filteredCommunities.length} Core Casts
                </button>
              </div>
            )}

            {/* Paginated Wikipedia Castes, Scheduled Castes, Scheduled Tribes & Clans Directory */}
            <div className="mt-6 pt-6 border-t border-stone-200 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm sm:text-base font-extrabold text-stone-900">
                    Wikipedia Castes, Scheduled Castes, Tribes &amp; Clans Directory (
                    {castDirectory
                      ? `${castDirectory.total.toLocaleString()} of ${castDirectory.totalCatalog.toLocaleString()} indexed`
                      : 'Loading directory...'}
                    )
                  </h4>
                  <p className="text-xs text-stone-500">
                    Live server-paginated encyclopedia entries spanning Indian Castes, Scheduled Castes, Scheduled Tribes (Adivasi), Rajput Clans, Maratha 96 Kuli Clans, and Jat Gotras.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'ALL', label: 'All Groups' },
                    { id: 'Caste / Community', label: 'Castes' },
                    { id: 'Scheduled Caste', label: 'Scheduled Castes' },
                    { id: 'Scheduled Tribe', label: 'Scheduled Tribes' },
                    { id: 'Rajput Clan', label: 'Rajput Clans' },
                    { id: 'Maratha', label: 'Maratha Clans' },
                    { id: 'Jat', label: 'Jat Clans' },
                  ].map((grp) => (
                    <button
                      key={grp.id}
                      type="button"
                      onClick={() => setCastDirFilter(grp.id)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                        castDirFilter === grp.id
                          ? 'bg-emerald-800 text-white'
                          : 'bg-stone-100 text-stone-700 hover:bg-stone-200/70'
                      }`}
                    >
                      {grp.label}
                    </button>
                  ))}
                </div>
              </div>

              {castDirError && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                  Wikipedia community directory could not be loaded ({castDirError}). Curated guides and the Live Jati Resolver above remain available.
                </div>
              )}

              {castDirLoading && !castDirectory && (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div key={idx} className="h-36 rounded-2xl border border-stone-200/70 bg-stone-50 animate-pulse" />
                  ))}
                </div>
              )}

              {castDirectory && castDirectory.items.length === 0 && (
                <div className="rounded-2xl border border-dashed border-stone-300 p-6 text-center text-xs text-stone-500">
                  No indexed Wikipedia community matched “{castSearch}” in this filter. Try switching to All Groups or check the Live 5,000+ Jati Resolver above.
                </div>
              )}

              {castDirectory && castDirectory.items.length > 0 && (
                <>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {castDirectory.items.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-stone-200/80 bg-white p-4 flex flex-col justify-between gap-2.5 shadow-xs"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.groupTypes.map((gt) => (
                              <span
                                key={gt}
                                className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 text-[10px] font-bold"
                              >
                                {gt}
                              </span>
                            ))}
                            {item.regionHints.slice(0, 2).map((hint) => (
                              <span
                                key={hint}
                                className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[10px] font-semibold"
                              >
                                {hint}
                              </span>
                            ))}
                          </div>
                          <h5 className="text-sm font-extrabold text-stone-900">{item.name}</h5>
                          <p className="text-xs text-stone-600 leading-relaxed line-clamp-4">{item.summary}</p>
                        </div>

                        <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <button
                            type="button"
                            onClick={() => {
                              persistProfile({ ...profile, subCaste: item.name });
                              setTab('my-profile');
                            }}
                            className="font-bold text-emerald-800 hover:underline cursor-pointer"
                          >
                            Set as My Cast / Sub-Cast →
                          </button>
                          {item.wikiUrl && (
                            <a
                              href={item.wikiUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-stone-500 hover:text-emerald-800 font-medium"
                            >
                              Wikipedia <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <span className="text-xs text-stone-500 font-medium">
                      Showing page {castDirectory.page} of {castDirectory.totalPages} ({castDirectory.total.toLocaleString()} matching communities)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={castDirectory.page <= 1 || castDirLoading}
                        onClick={() => setCastDirPage((p) => Math.max(1, p - 1))}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-stone-300 bg-white text-xs font-bold text-stone-800 disabled:opacity-40 hover:border-emerald-700 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" /> Previous
                      </button>
                      <button
                        type="button"
                        disabled={castDirectory.page >= castDirectory.totalPages || castDirLoading}
                        onClick={() => setCastDirPage((p) => Math.min(castDirectory.totalPages, p + 1))}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-emerald-800 text-xs font-bold text-white disabled:opacity-40 hover:bg-emerald-900 cursor-pointer disabled:cursor-not-allowed"
                      >
                        Next <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {tab === 'gotra' && (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-stone-900">
                  Gotra, Pravara &amp; Kalpa Sutra Encyclopedia ({filteredGotras.length})
                </h3>
                <p className="text-xs text-stone-500">
                  Browse by Sapta-Rishi lineage (Angirasa, Bhrigu, Kashyapa, Vasishtha, Vishwamitra, Atri, Agastya), Vishwakarma 5 Gotras, and Mercantile Clan Gotras.
                </p>
              </div>
              <div className="relative w-full md:w-72 shrink-0">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={gotraSearch}
                  onChange={(e) => setGotraSearch(e.target.value)}
                  placeholder="Search Gotra, Rishi, Pravara, or Sutra..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 bg-[#fdfbf7] text-xs text-stone-900 focus:outline-none focus:border-emerald-700"
                />
              </div>
            </div>

            {/* Root Rishi Group Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              {RISHI_FILTERS.map((rf) => (
                <button
                  key={rf}
                  type="button"
                  onClick={() => setGotraRootFilter(rf)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                    gotraRootFilter === rf
                      ? 'bg-amber-600 text-white'
                      : 'bg-stone-100 text-stone-600 hover:bg-amber-100/70'
                  }`}
                >
                  {rf === 'ALL' ? `All Lineages (${GOTRA_DIRECTORY.length})` : rf}
                </button>
              ))}
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredGotras.map((g) => {
                const isMine = profile.gotraId === g.id;
                return (
                  <div
                    key={g.id}
                    className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                      isMine ? 'border-amber-500 bg-amber-50/40' : 'border-stone-200/80 bg-[#fdfbf7]'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className="px-2 py-0.5 rounded-full bg-stone-200/70 text-stone-700 text-[10px] font-bold">
                              {g.rootRishiGroup}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-bold">
                              {g.pravaraType}
                            </span>
                          </div>
                          <h4 className="text-sm font-bold text-stone-900">{g.name}</h4>
                        </div>
                        {isMine && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-bold shrink-0">
                            My Gotra
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-semibold text-emerald-900">{g.rishiFounder}</div>
                      <p className="text-xs text-stone-600 leading-relaxed">{g.overview}</p>
                      <div className="text-[11px] text-stone-600">
                        <strong className="text-stone-800">Pravara:</strong> {g.pravaraSages.join(' · ')}
                      </div>
                      <div className="text-[11px] text-stone-600">
                        <strong className="text-stone-800">Veda:</strong> {g.vedaShakha}
                      </div>
                      <div className="text-[11px] text-stone-600">
                        <strong className="text-stone-800">Kalpa Sutra:</strong> {g.kalpaSutra}
                      </div>
                      <div className="text-[11px] text-stone-500">
                        <strong className="text-stone-700">Regions / Surnames:</strong> {g.commonRegions.slice(0, 3).join(', ')} ·{' '}
                        {g.sampleSurnames.slice(0, 5).join(', ')}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-stone-200/70 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          persistProfile({ ...profile, gotraId: g.id });
                          setTab('my-profile');
                        }}
                        className="text-xs font-bold text-emerald-800 hover:underline cursor-pointer"
                      >
                        {isMine ? 'Selected as My Gotra ✓' : 'Set as My Gotra →'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          persistProfile({ ...profile, gotraId: g.id });
                          setLuminaryScope('my-match');
                          setTab('great-people');
                        }}
                        className="text-[11px] font-semibold text-amber-800 hover:underline cursor-pointer"
                      >
                        Gotra Luminaries
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'my-history' && (
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-stone-900">My History &amp; Migration Notes</h3>
                <button
                  type="button"
                  onClick={downloadChronicle}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-stone-300 bg-white text-xs font-bold text-stone-800 hover:border-emerald-700 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Export Chronicle
                </button>
              </div>

              <label className="block space-y-1 text-xs font-semibold text-stone-700">
                <span>Family Origin Story, Kul &amp; Ancestral Memories</span>
                <textarea
                  rows={4}
                  value={profile.familyHistoryNotes}
                  onChange={(e) => persistProfile({ ...profile, familyHistoryNotes: e.target.value })}
                  placeholder="Write where your great-grandparents came from, family professions, or festivals..."
                  className="w-full p-3 rounded-xl border border-stone-200 bg-[#fdfbf7] text-sm text-stone-900 focus:outline-none focus:border-emerald-700"
                />
              </label>

              <form onSubmit={addChapter} className="rounded-2xl border border-stone-200 bg-[#fdfbf7] p-4 space-y-3">
                <div className="text-xs font-bold text-stone-800">Add a Chapter to My History</div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    value={chapterYear}
                    onChange={(e) => setChapterYear(e.target.value)}
                    placeholder="Year (e.g. 1962)"
                    className="col-span-1 px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs text-stone-900"
                  />
                  <input
                    value={chapterTitle}
                    onChange={(e) => setChapterTitle(e.target.value)}
                    placeholder="Milestone title"
                    required
                    className="col-span-2 px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs text-stone-900"
                  />
                </div>
                <textarea
                  rows={2}
                  value={chapterStory}
                  onChange={(e) => setChapterStory(e.target.value)}
                  placeholder="Describe what happened and who was part of it..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs text-stone-900"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add History Entry
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-3">
              <h3 className="text-base font-bold text-stone-900">Recorded Family Timeline ({profile.chapters.length})</h3>
              {profile.chapters.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 p-6 text-center text-xs text-stone-500">
                  No timeline entries yet. Add your earliest remembered family milestone on the left.
                </div>
              ) : (
                <div className="space-y-3">
                  {profile.chapters.map((ch) => (
                    <div
                      key={ch.id}
                      className="rounded-2xl border border-stone-200 bg-[#fdfbf7] p-4 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-950 text-[11px] font-bold">
                          {ch.year}
                        </span>
                        <div className="text-sm font-bold text-stone-900">{ch.title}</div>
                        {ch.story && <p className="text-xs text-stone-600 leading-relaxed">{ch.story}</p>}
                      </div>
                      <button
                        type="button"
                        aria-label={`Delete ${ch.title}`}
                        onClick={() => removeChapter(ch.id)}
                        className="p-1.5 rounded-lg text-stone-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'gotra-gk' && (
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                  <ScrollText className="w-4 h-4 text-emerald-700" /> General Knowledge About Gotras ({filteredGkTopics.length})
                </h3>
                <div className="flex flex-wrap gap-1">
                  {GK_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setGkCategory(cat)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                        gkCategory === cat ? 'bg-emerald-800 text-white' : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {cat === 'ALL' ? 'All' : cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {filteredGkTopics.map((topic) => (
                  <div key={topic.id} className="rounded-2xl border border-stone-200/80 bg-[#fdfbf7] p-4 space-y-2">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-bold">
                      {topic.category}
                    </span>
                    <h4 className="text-sm font-bold text-stone-900">{topic.question}</h4>
                    <p className="text-xs font-semibold text-stone-800">{topic.shortAnswer}</p>
                    <p className="text-xs text-stone-600 leading-relaxed">{topic.details}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-stone-900">Quick Gotra &amp; Lineage Quiz</h3>
                <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-950 text-xs font-bold">
                  Score: {quizScore} / {GOTRA_QUIZ_QUESTIONS.length}
                </span>
              </div>
              <div className="space-y-4">
                {GOTRA_QUIZ_QUESTIONS.map((q, qi) => {
                  const chosen = quizAnswers[qi];
                  const answered = chosen !== undefined;
                  return (
                    <div key={q.prompt} className="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-4 space-y-2.5">
                      <div className="text-xs font-bold text-stone-900">
                        Q{qi + 1}. {q.prompt}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {q.options.map((opt, oi) => {
                          const isCorrect = oi === q.answerIndex;
                          const isPicked = chosen === oi;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setQuizAnswers((prev) => ({ ...prev, [qi]: oi }))}
                              className={`px-3 py-2 rounded-xl border text-xs font-semibold text-left transition-all cursor-pointer ${
                                !answered
                                  ? 'border-stone-200 bg-white hover:border-emerald-700'
                                  : isCorrect
                                    ? 'border-emerald-600 bg-emerald-100 text-emerald-950'
                                    : isPicked
                                      ? 'border-rose-400 bg-rose-100 text-rose-900'
                                      : 'border-stone-200 bg-white/70 text-stone-500'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {answered && (
                        <div className="text-[11px] text-emerald-950 flex items-start gap-1.5 pt-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                          <span>{q.explanation}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'qna' && (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-stone-900">
                  Casts &amp; Gotras Complete Q&amp;A Knowledge Bank ({filteredQna.length} of {CASTE_GOTRA_QNA.length})
                </h3>
                <p className="text-xs text-stone-500">
                  In-depth answers on Origins, Non-Discrimination Ethics, Sapta-Rishi Pravaras, Vedic Gotras, Indian Castes &amp; Clans, Marriage Customs &amp; Luminaries.
                </p>
              </div>
              <div className="relative w-full md:w-80 shrink-0">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={qnaSearch}
                  onChange={(e) => setQnaSearch(e.target.value)}
                  placeholder={`Search ${CASTE_GOTRA_QNA.length} Q&As (e.g. Origins, Ethics, Pravara)...`}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 bg-[#fdfbf7] text-xs text-stone-900 focus:outline-none focus:border-emerald-700"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setQnaCategory('ALL')}
                  className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                    qnaCategory === 'ALL' ? 'bg-emerald-800 text-white' : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  All ({CASTE_GOTRA_QNA.length})
                </button>
                {QNA_CATEGORIES.map((cat) => {
                  const count = CASTE_GOTRA_QNA.filter((item) => item.category === cat).length;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setQnaCategory(cat)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                        qnaCategory === cat ? 'bg-emerald-800 text-white' : 'bg-stone-100 text-stone-600 hover:bg-stone-200/70'
                      }`}
                    >
                      {cat} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={expandAllVisibleQna}
                  className="px-2.5 py-1 rounded-full border border-stone-200 bg-white text-stone-700 font-semibold hover:border-emerald-700 cursor-pointer"
                >
                  Expand All Visible
                </button>
                <button
                  type="button"
                  onClick={() => setOpenQnaIds({})}
                  className="px-2.5 py-1 rounded-full border border-stone-200 bg-white text-stone-700 font-semibold hover:border-stone-400 cursor-pointer"
                >
                  Collapse All
                </button>
              </div>
            </div>

            {visibleQna.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-300 p-6 text-center text-xs text-stone-500">
                No Q&amp;As matched that search. Try clearing the search filter.
              </div>
            ) : (
              <div className="space-y-2.5">
                {visibleQna.map((item, idx) => {
                  const isOpen = !!openQnaIds[item.id];
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-stone-200/80 bg-[#fdfbf7] overflow-hidden"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => toggleQna(item.id)}
                        className="w-full px-4 py-3 text-left flex items-start justify-between gap-3 hover:bg-amber-50/40 transition-colors cursor-pointer"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-extrabold text-emerald-800">Q{idx + 1}.</span>
                            <span className="px-2 py-0.5 rounded-full bg-stone-200/70 text-stone-700 text-[10px] font-bold">
                              {item.category}
                            </span>
                          </div>
                          <div className="text-sm font-bold text-stone-900">{item.question}</div>
                        </div>
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4 text-stone-500 shrink-0 mt-1" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-stone-500 shrink-0 mt-1" />
                        )}
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-3.5 pt-1 border-t border-stone-200/60 bg-white text-xs text-stone-700 leading-relaxed">
                          {item.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {!qnaSearch.trim() && qnaCategory === 'ALL' && qnaLimit < filteredQna.length && (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setQnaLimit((prev) => Math.min(prev + 25, filteredQna.length))}
                  className="px-5 py-2.5 rounded-full bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900 cursor-pointer"
                >
                  Show 25 More ({visibleQna.length} of {filteredQna.length} shown)
                </button>
                <button
                  type="button"
                  onClick={() => setQnaLimit(filteredQna.length)}
                  className="px-5 py-2.5 rounded-full border border-stone-300 bg-white text-stone-800 text-xs font-bold hover:border-emerald-700 cursor-pointer"
                >
                  Show All {filteredQna.length} Questions
                </button>
              </div>
            )}
          </div>
        )}

        {tab === 'great-people' && (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-stone-900">
                  Great People in My Cast &amp; My Gotra ({visibleLuminaries.length})
                </h3>
                <p className="text-xs text-stone-500">
                  Matching <strong>{selectedCommunity?.name ?? 'All Communities'}</strong> and{' '}
                  <strong>{selectedGotra?.name ?? 'All Gotras'}</strong>.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex p-1 rounded-full bg-stone-100 border border-stone-200">
                  <button
                    type="button"
                    onClick={() => setLuminaryScope('my-match')}
                    className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                      luminaryScope === 'my-match' ? 'bg-emerald-800 text-white' : 'text-stone-600'
                    }`}
                  >
                    My Cast &amp; Gotra ({myMatchedLuminaries.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setLuminaryScope('all')}
                    className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                      luminaryScope === 'all' ? 'bg-emerald-800 text-white' : 'text-stone-600'
                    }`}
                  >
                    All ({HERITAGE_LUMINARIES.length})
                  </button>
                </div>

                <select
                  value={luminaryField}
                  onChange={(e) => setLuminaryField(e.target.value)}
                  className="px-3 py-1.5 rounded-full border border-stone-200 bg-[#fdfbf7] text-xs font-semibold text-stone-800"
                >
                  <option value="ALL">All Fields</option>
                  <option value="Ancient Sage & Scholar">Ancient Sages &amp; Scholars</option>
                  <option value="Freedom Movement & Ruler">Freedom Movement &amp; Rulers</option>
                  <option value="Science & Mathematics">Science &amp; Mathematics</option>
                  <option value="Literature, Arts & Reform">Literature, Arts &amp; Reform</option>
                </select>

                <input
                  value={luminarySearch}
                  onChange={(e) => setLuminarySearch(e.target.value)}
                  placeholder="Filter name or field..."
                  className="px-3 py-1.5 rounded-full border border-stone-200 bg-[#fdfbf7] text-xs text-stone-900"
                />
              </div>
            </div>

            {visibleLuminaries.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-300 p-6 text-center text-xs text-stone-500">
                No luminaries matched that filter. Try switching to <strong>All ({HERITAGE_LUMINARIES.length})</strong> or clearing search.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {visibleLuminaries.map((person) => {
                  const matchesCast = person.communityIds.includes(profile.communityId);
                  const matchesGotra = person.gotraIds.includes(profile.gotraId);
                  return (
                    <div
                      key={person.id}
                      className="rounded-2xl border border-stone-200/80 bg-[#fdfbf7] p-4 space-y-2.5 flex flex-col justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full bg-stone-200/70 text-stone-700 text-[10px] font-bold">
                            {person.era}
                          </span>
                          {matchesCast && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-bold">
                              Matches My Cast
                            </span>
                          )}
                          {matchesGotra && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                              Matches My Gotra
                            </span>
                          )}
                        </div>
                        <h4 className="text-sm font-extrabold text-stone-900">{person.name}</h4>
                        <div className="text-xs font-semibold text-emerald-800">{person.tagline}</div>
                        <p className="text-xs text-stone-600 leading-relaxed">{person.contribution}</p>
                      </div>
                      <div className="text-[11px] font-medium text-stone-500 pt-2 border-t border-stone-200/70">
                        {person.field}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
