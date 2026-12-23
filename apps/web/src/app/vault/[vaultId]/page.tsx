'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { API_BASE_URL, apiFetch, getStoredToken } from '@/lib/api';
import type {
  DisplayQualifierMode,
  GraphDomain,
  HistoricalStatus,
  RelationshipType,
  TerminologyPackId,
} from '@proudlineage/contracts';
import type { KinshipResolutionResult } from '@proudlineage/kinship-engine';
import {
  BillingUpgradeModal,
  CourtyardFeedView,
  FanChartView,
  KeepsakeBookView,
  RelationshipPathFinder,
  TreeDiagnosticsView,
  VaultDirectoryView,
  VaultInsightsView,
  type BillingStatusPayload,
} from '@/components/VaultRichPanels';
import {
  Check,
  CreditCard,
  Download,
  MapPin,
  Mic,
  Play,
  Printer,
  Search,
  Send,
  Square,
  Trash2,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

interface VaultGraphPayload {
  vault: {
    id: string;
    name: string;
    graph_version: number;
    terminology_pack: TerminologyPackId;
    display_qualifier_mode: DisplayQualifierMode;
    subscription_tier: string;
    subscription_status: string;
  };
  persons: Array<{
    id: string;
    version_id: number;
    gender: 'M' | 'F' | 'X' | 'U';
    living_status: string;
    privacy_class: string;
    birth_date: string | null;
    death_date: string | null;
    birth_order_ordinal: number | null;
    hometown: string | null;
    display_name: string;
    names: Array<{ lang_script: string; full_name: string; name_type: string; is_primary: boolean }>;
  }>;
  relationships: Array<{
    id: string;
    graph_domain: GraphDomain;
    rel_type: RelationshipType;
    from_person_id: string;
    to_person_id: string;
    historical_status: HistoricalStatus;
  }>;
  anchorPersonId: string | null;
  kinshipBadges: Record<string, KinshipResolutionResult>;
}

interface TimelinePayload {
  events: Array<{
    id: string;
    person_id: string;
    person_name: string | null;
    event_type: string;
    title: string;
    description: string | null;
    event_date: string | null;
    location: string | null;
  }>;
  voiceMemories: Array<{
    id: string;
    person_id: string;
    person_name: string | null;
    duration_ms: number;
    prompt_text: string | null;
    transcript_status: string;
    transcript_text: string | null;
    asr_provider: string | null;
    created_at: string;
  }>;
  onThisDecade: Array<{ id: string; title: string; description: string | null; event_date: string | null }>;
  reminders: Array<{ id: string; full_name: string; birth_date: string }>;
}

interface AssertionRow {
  id: string;
  entity_type: string;
  entity_id: string | null;
  field_name: string;
  proposed_value: Record<string, unknown>;
  status: string;
  source_type: string;
  transcript_span_start_ms: number | null;
  transcript_span_end_ms: number | null;
  transcript_verbatim: string | null;
  confidence_score: number | null;
  author_name: string | null;
  created_at: string;
}

const VOICE_PROMPTS = [
  { id: 'meet', text: 'How did Dada and Dadi meet, and what was Jaipur like then?' },
  { id: 'migration', text: 'Tell us about the family move or first home abroad.' },
  { id: 'festival', text: 'What is your favorite Diwali or wedding memory from childhood?' },
];

export default function VaultWorkspacePage() {
  const { vaultId } = useParams<{ vaultId: string }>();
  const [workspaceMode, setWorkspaceMode] = useState<
    'TREE' | 'FAN_CHART' | 'COURTYARD' | 'DIRECTORY' | 'INSIGHTS' | 'PATH_FINDER' | 'DIAGNOSTICS' | 'KEEPSAKE'
  >('TREE');
  const [storyPromptShareUrl, setStoryPromptShareUrl] = useState<string | null>(null);
  const [storyPromptWaText, setStoryPromptWaText] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<'INSPECTOR' | 'TIMELINE' | 'VOICE' | 'QUEUE' | 'EXPORT'>('INSPECTOR');
  const [elderMode, setElderMode] = useState(false);
  const [isPublicReadOnly, setIsPublicReadOnly] = useState(false);
  const [billingOpen, setBillingOpen] = useState(false);
  const [billingStatus, setBillingStatus] = useState<BillingStatusPayload | null>(null);
  const [highlightedPathIds, setHighlightedPathIds] = useState<Set<string> | null>(null);

  const [graph, setGraph] = useState<VaultGraphPayload | null>(null);
  const [timeline, setTimeline] = useState<TimelinePayload | null>(null);
  const [assertions, setAssertions] = useState<AssertionRow[]>([]);
  const [anchorPersonId, setAnchorPersonId] = useState<string>('');
  const [selectedPersonId, setSelectedPersonId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [zoom, setZoom] = useState(0.9);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [consentOpen, setConsentOpen] = useState(false);
  const [participantsText, setParticipantsText] = useState('Savitri Dadi, Aarav');
  const [cloudAiOptIn, setCloudAiOptIn] = useState(true);
  const [selectedPrompt, setSelectedPrompt] = useState(VOICE_PROMPTS[0]);
  const [recording, setRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [recordMs, setRecordMs] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordStartRef = useRef<number>(0);

  const [newPersonName, setNewPersonName] = useState('');
  const [newPersonDeva, setNewPersonDeva] = useState('');
  const [newPersonGender, setNewPersonGender] = useState<'M' | 'F'>('M');
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [milestoneDate, setMilestoneDate] = useState('2026-12-09');
  const [successorName, setSuccessorName] = useState('');
  const [successorContact, setSuccessorContact] = useState('');
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [remoteSearchIds, setRemoteSearchIds] = useState<Set<string> | null>(null);
  const [searchVariants, setSearchVariants] = useState<string[]>([]);
  const [members, setMembers] = useState<Array<{ id: string; display_name: string; role: string; branch_scope: string }>>([]);
  const [telemetry, setTelemetry] = useState<Record<string, unknown> | null>(null);
  const [editHometown, setEditHometown] = useState('');
  const [editBirthDate, setEditBirthDate] = useState('');
  const [relTargetId, setRelTargetId] = useState('');
  const [relType, setRelType] = useState<'BIO_PARENT_OF' | 'ADOPTIVE_PARENT_OF' | 'SPOUSE_OF'>('BIO_PARENT_OF');

  const loadWorkspace = useCallback(
    async (anchorOverride?: string) => {
      setError(null);
      try {
        const q = anchorOverride ? `?anchorPersonId=${encodeURIComponent(anchorOverride)}` : '';
        const hasToken = Boolean(getStoredToken());
        if (!hasToken) {
          const g = await apiFetch<VaultGraphPayload>(`/v1/public/vaults/${vaultId}/graph${q}`);
          setIsPublicReadOnly(true);
          setGraph(g);
          setTimeline({ events: [], voiceMemories: [], onThisDecade: [], reminders: [] });
          setAssertions([]);
          const activeAnchor = anchorOverride ?? g.anchorPersonId ?? g.persons[0]?.id ?? '';
          setAnchorPersonId(activeAnchor);
          if (g.persons[0]) setSelectedPersonId((prev) => prev || g.persons[0].id);
          return;
        }

        setIsPublicReadOnly(false);
        const [g, t, a, mRes, telRes, billRes] = await Promise.all([
          apiFetch<VaultGraphPayload>(`/v1/vaults/${vaultId}/graph${q}`),
          apiFetch<TimelinePayload>(`/v1/vaults/${vaultId}/timeline`),
          apiFetch<{ assertions: AssertionRow[] }>(`/v1/vaults/${vaultId}/assertions`),
          apiFetch<{ members: Array<{ id: string; display_name: string; role: string; branch_scope: string }> }>(
            `/v1/vaults/${vaultId}/members`,
          ).catch(() => ({ members: [] })),
          apiFetch<Record<string, unknown>>(`/v1/vaults/${vaultId}/telemetry`).catch(() => null),
          apiFetch<BillingStatusPayload>(`/v1/vaults/${vaultId}/billing/status`).catch(() => null),
        ]);
        setGraph(g);
        setTimeline(t);
        setAssertions(a.assertions);
        setMembers(mRes.members ?? []);
        setTelemetry(telRes);
        setBillingStatus(billRes);
        const activeAnchor = anchorOverride ?? g.anchorPersonId ?? g.persons[0]?.id ?? '';
        setAnchorPersonId(activeAnchor);
        if (g.persons[0]) setSelectedPersonId((prev) => prev || g.persons[0].id);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Sign in via Create Vault to access private vaults.');
      }
    },
    [vaultId],
  );

  useEffect(() => {
    const focusParam = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('focus') : null;
    if (focusParam) setSelectedPersonId(focusParam);
    loadWorkspace(focusParam ?? undefined);
  }, [loadWorkspace]);

  useEffect(() => {
    const p = graph?.persons.find((x) => x.id === selectedPersonId);
    if (p) {
      setEditHometown(p.hometown ?? '');
      setEditBirthDate(p.birth_date ?? '');
    }
  }, [graph, selectedPersonId]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q || isPublicReadOnly) {
      setRemoteSearchIds(null);
      setSearchVariants([]);
      return;
    }
    const timer = setTimeout(() => {
      apiFetch<{ results: Array<{ id: string }>; variants: string[] }>(
        `/v1/vaults/${vaultId}/search?q=${encodeURIComponent(q)}`,
      )
        .then((res) => {
          setRemoteSearchIds(new Set(res.results.map((r) => r.id)));
          setSearchVariants(res.variants ?? []);
        })
        .catch(() => {
          setRemoteSearchIds(null);
        });
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery, isPublicReadOnly, vaultId]);

  // Centered generational pedigree layout with spousal generation alignment
  const treeLayout = useMemo(() => {
    if (!graph) return { positions: new Map<string, { x: number; y: number }>(), width: 1000, height: 600 };
    const parentCounts = new Map<string, number>();
    const childrenMap = new Map<string, string[]>();
    const partnerMap = new Map<string, string[]>();

    for (const r of graph.relationships) {
      if (r.graph_domain === 'BIO_PARENTAGE' || r.graph_domain === 'LEGAL_SOCIAL') {
        parentCounts.set(r.to_person_id, (parentCounts.get(r.to_person_id) ?? 0) + 1);
        const list = childrenMap.get(r.from_person_id) ?? [];
        list.push(r.to_person_id);
        childrenMap.set(r.from_person_id, list);
      } else if (r.graph_domain === 'PARTNERSHIP') {
        const l1 = partnerMap.get(r.from_person_id) ?? [];
        l1.push(r.to_person_id);
        partnerMap.set(r.from_person_id, l1);
        const l2 = partnerMap.get(r.to_person_id) ?? [];
        l2.push(r.from_person_id);
        partnerMap.set(r.to_person_id, l2);
      }
    }

    const levelMap = new Map<string, number>();
    const queue = graph.persons
      .filter((p) => (parentCounts.get(p.id) ?? 0) === 0 && !(partnerMap.has(p.id) && (parentCounts.get(partnerMap.get(p.id)![0]) ?? 0) > 0))
      .map((p) => ({ id: p.id, lvl: 0 }));
    while (queue.length > 0) {
      const curr = queue.shift()!;
      if ((levelMap.get(curr.id) ?? -1) >= curr.lvl) continue;
      levelMap.set(curr.id, curr.lvl);
      for (const ch of childrenMap.get(curr.id) ?? []) {
        queue.push({ id: ch, lvl: curr.lvl + 1 });
      }
    }

    // Align married-in spouses (no ancestors in vault) to their partner's generation
    for (const p of graph.persons) {
      if ((parentCounts.get(p.id) ?? 0) === 0) {
        const partnerLevel = (partnerMap.get(p.id) ?? [])
          .map((pid) => levelMap.get(pid))
          .find((l): l is number => l !== undefined);
        if (partnerLevel !== undefined) {
          levelMap.set(p.id, partnerLevel);
        }
      }
    }
    for (const p of graph.persons) {
      if (!levelMap.has(p.id)) levelMap.set(p.id, 1);
    }

    // Group partners adjacent inside each generation row
    const byLevel = new Map<number, typeof graph.persons>();
    let maxCols = 1;
    const personById = new Map(graph.persons.map((p) => [p.id, p]));
    const placed = new Set<string>();

    for (const p of graph.persons) {
      if (placed.has(p.id)) continue;
      const l = levelMap.get(p.id) ?? 0;
      const arr = byLevel.get(l) ?? [];
      arr.push(p);
      placed.add(p.id);
      for (const pid of partnerMap.get(p.id) ?? []) {
        const partner = personById.get(pid);
        if (partner && !placed.has(pid) && (levelMap.get(pid) ?? 0) === l) {
          arr.push(partner);
          placed.add(pid);
        }
      }
      byLevel.set(l, arr);
      maxCols = Math.max(maxCols, arr.length);
    }

    const cardW = 216;
    const gapX = 24;
    const rowH = 156;
    const totalWidth = Math.max(960, maxCols * (cardW + gapX) + 80);
    const positions = new Map<string, { x: number; y: number }>();

    for (const [lvl, list] of byLevel.entries()) {
      const rowWidth = list.length * cardW + (list.length - 1) * gapX;
      const startX = Math.max(40, (totalWidth - rowWidth) / 2);
      list.forEach((p, idx) => {
        positions.set(p.id, { x: startX + idx * (cardW + gapX), y: 40 + lvl * rowH });
      });
    }
    return {
      positions,
      width: totalWidth,
      height: Math.max(580, (byLevel.size + 1) * rowH + 40),
    };
  }, [graph]);

  const pivotEgo = async (personId: string) => {
    setAnchorPersonId(personId);
    await loadWorkspace(personId);
    const name = graph?.persons.find((p) => p.id === personId)?.display_name ?? 'Relative';
    setNotice(`Perspective shifted to ${name}.`);
  };

  const addRelative = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPersonName.trim()) return;
    try {
      const names = [{ name_type: 'BIRTH', lang_script: 'en', full_name: newPersonName.trim(), is_primary: true }];
      if (newPersonDeva.trim()) {
        names.push({ name_type: 'BIRTH', lang_script: 'hi-Deva', full_name: newPersonDeva.trim(), is_primary: false });
      }
      await apiFetch(`/v1/vaults/${vaultId}/persons`, {
        method: 'POST',
        body: JSON.stringify({ gender: newPersonGender, living_status: 'LIVING', privacy_class: 'FAMILY_LIVING', names }),
      });
      setNewPersonName('');
      setNewPersonDeva('');
      await loadWorkspace(anchorPersonId);
      setNotice('Relative saved to vault.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to add relative';
      if (msg.toLowerCase().includes('free core') || msg.toLowerCase().includes('upgrade')) {
        setBillingOpen(true);
      }
      setError(msg);
    }
  };

  const resolveRelativeAge = async (olderId: string, youngerId: string) => {
    try {
      await apiFetch(`/v1/vaults/${vaultId}/relative-age`, {
        method: 'POST',
        body: JSON.stringify({ older_person_id: olderId, younger_person_id: youngerId }),
      });
      await loadWorkspace(anchorPersonId);
      setNotice('Relative age assertion recorded.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save relative age');
    }
  };

  const startOpusRecording = async () => {
    setConsentOpen(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : undefined;
      const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 24_000 });
      chunksRef.current = [];
      recordStartRef.current = Date.now();
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType ?? 'audio/webm' });
        setRecordedBlob(blob);
        setRecordedUrl(URL.createObjectURL(blob));
        setRecordMs(Math.max(1500, Date.now() - recordStartRef.current));
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start(250);
      mediaRecorderRef.current = recorder;
      setRecording(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Microphone permission required.');
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const saveRecordedMemory = async () => {
    if (!recordedBlob || !selectedPersonId) return;
    try {
      const presign = await apiFetch<{ memory: { id: string }; upload_url: string }>(
        `/v1/vaults/${vaultId}/memories/presign`,
        {
          method: 'POST',
          body: JSON.stringify({
            person_id: selectedPersonId,
            duration_ms: recordMs,
            size_bytes: recordedBlob.size,
            codec: 'opus_24kbps_webm',
            prompt_id: selectedPrompt.id,
            prompt_text: selectedPrompt.text,
            all_party_consent_attested: true,
            consent_participants: participantsText.split(',').map((s) => s.trim()).filter(Boolean),
            cloud_ai_opt_in: cloudAiOptIn,
            privacy_class: 'FAMILY_LIVING',
          }),
        },
      );
      await fetch(presign.upload_url, {
        method: 'PUT',
        headers: { 'Content-Type': recordedBlob.type || 'audio/webm;codecs=opus' },
        body: recordedBlob,
      });
      const comp = await apiFetch<{ message: string }>(`/v1/vaults/${vaultId}/memories/${presign.memory.id}/complete`, {
        method: 'POST',
      });
      setRecordedBlob(null);
      setRecordedUrl(null);
      setNotice(comp.message);
      await loadWorkspace(anchorPersonId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Voice upload failed');
    }
  };

  const reviewAssertion = async (assertionId: string, decision: 'ACCEPTED' | 'DISPUTED' | 'REJECTED') => {
    try {
      await apiFetch(`/v1/vaults/${vaultId}/assertions/${assertionId}/review`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      await loadWorkspace(anchorPersonId);
      setNotice(`Assertion marked ${decision}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Review failed');
    }
  };

  const addMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!milestoneTitle.trim() || !selectedPersonId) return;
    try {
      await apiFetch(`/v1/vaults/${vaultId}/events`, {
        method: 'POST',
        body: JSON.stringify({
          person_id: selectedPersonId,
          event_type: 'CUSTOM',
          title: milestoneTitle.trim(),
          event_date: milestoneDate,
        }),
      });
      setMilestoneTitle('');
      await loadWorkspace(anchorPersonId);
      setNotice('Milestone pinned.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create milestone');
    }
  };

  const createInvite = async () => {
    if (!selectedPersonId) return;
    try {
      const res = await apiFetch<{ invite_url: string }>(`/v1/vaults/${vaultId}/invites`, {
        method: 'POST',
        body: JSON.stringify({
          target_person_id: selectedPersonId,
          inviter_person_id: anchorPersonId || undefined,
          role: 'CONTRIBUTOR',
          branch_scope: 'ALL',
        }),
      });
      setInviteUrl(res.invite_url);
      setNotice('Invite link generated.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate invite';
      if (msg.toLowerCase().includes('free core') || msg.toLowerCase().includes('upgrade')) {
        setBillingOpen(true);
      }
      setError(msg);
    }
  };

  const handleGedcomUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const buf = await file.arrayBuffer();
    const b64 = btoa(String.fromCharCode(...new Uint8Array(buf)));
    try {
      const res = await apiFetch<{ batch: { id: string; summary: { individuals: number; families: number } } }>(
        `/v1/vaults/${vaultId}/gedcom/import`,
        { method: 'POST', body: JSON.stringify({ filename: file.name, base64_content: b64 }) },
      );
      await apiFetch(`/v1/vaults/${vaultId}/gedcom/import/${res.batch.id}/commit`, { method: 'POST' });
      await loadWorkspace(anchorPersonId);
      setNotice(`Imported ${res.batch.summary.individuals} individuals.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'GEDCOM import failed');
    }
  };

  const updateVaultSetting = async (patch: {
    terminology_pack?: TerminologyPackId;
    display_qualifier_mode?: DisplayQualifierMode;
  }) => {
    if (isPublicReadOnly) {
      setNotice('Sign in via Create Vault to persist custom terminology packs to your own vault.');
      return;
    }
    try {
      await apiFetch(`/v1/vaults/${vaultId}`, { method: 'PATCH', body: JSON.stringify(patch) });
      await loadWorkspace(anchorPersonId);
      setNotice('Vault display preferences updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update vault preferences');
    }
  };

  const updateSelectedPersonOcc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPerson) return;
    try {
      await apiFetch(`/v1/vaults/${vaultId}/persons/${selectedPerson.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          expected_version_id: selectedPerson.version_id,
          hometown: editHometown.trim() || null,
          birth_date: editBirthDate.trim() || null,
        }),
      });
      await loadWorkspace(anchorPersonId);
      setNotice(`Saved v${selectedPerson.version_id + 1} via OCC.`);
    } catch (err) {
      await loadWorkspace(anchorPersonId);
      setError(err instanceof Error ? err.message : 'Concurrent conflict queued as DISPUTED');
    }
  };

  const addRelationship = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPersonId || !relTargetId || relTargetId === selectedPersonId) return;
    const domain = relType === 'SPOUSE_OF' ? 'PARTNERSHIP' : relType === 'ADOPTIVE_PARENT_OF' ? 'LEGAL_SOCIAL' : 'BIO_PARENTAGE';
    try {
      await apiFetch(`/v1/vaults/${vaultId}/relationships`, {
        method: 'POST',
        body: JSON.stringify({
          graph_domain: domain,
          rel_type: relType,
          from_person_id: selectedPersonId,
          to_person_id: relTargetId,
        }),
      });
      setRelTargetId('');
      await loadWorkspace(anchorPersonId);
      setNotice('Graph edge validated & added.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create relationship');
    }
  };

  const triggerDsarExport = async () => {
    try {
      const data = await apiFetch<Record<string, unknown>>(`/v1/vaults/${vaultId}/privacy/dsar/export`);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `proudlineage-dsar-${vaultId}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setNotice('DSAR portability JSON downloaded.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'DSAR export requires sign-in');
    }
  };

  const triggerErasure = async () => {
    if (!selectedPerson || isPublicReadOnly) return;
    try {
      await apiFetch(`/v1/vaults/${vaultId}/privacy/dsar/erase/${selectedPerson.id}`, { method: 'POST' });
      await loadWorkspace(anchorPersonId);
      setNotice('Cryptographic erasure complete. Structural tombstone preserved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erasure failed');
    }
  };

  const selectedPerson = graph?.persons.find((p) => p.id === selectedPersonId);
  const selectedKinship = selectedPersonId ? graph?.kinshipBadges[selectedPersonId] : undefined;
  const matchedIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !graph) return highlightedPathIds;
    const merged = new Set<string>(remoteSearchIds ?? []);
    for (const p of graph.persons) {
      if (
        p.display_name.toLowerCase().includes(q) ||
        p.names.some((n) => n.full_name.toLowerCase().includes(q)) ||
        (p.hometown ?? '').toLowerCase().includes(q)
      ) {
        merged.add(p.id);
      }
    }
    return merged;
  }, [graph, searchQuery, remoteSearchIds, highlightedPathIds]);

  const pendingQueueCount = assertions.filter((a) => a.status === 'DISPUTED' || a.status === 'PROPOSED').length;

  return (
    <div className={`flex flex-col min-h-[calc(100vh-56px)] ${elderMode ? 'text-lg' : 'text-sm'}`}>
      {/* Architectural Workspace Sub-Header */}
      <div className="border-b border-[#e4dfd7] bg-white px-5 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="font-semibold text-base text-stone-900 truncate">
                {graph?.vault.name ?? 'Loading Vault...'}
              </h1>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-900 border border-emerald-200 shrink-0">
                v{graph?.vault.graph_version ?? 1} • {graph?.vault.terminology_pack ?? 'hi-IN-north'}
              </span>
              {isPublicReadOnly && (
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200 shrink-0">
                  Public Record
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-emerald-700 absolute left-3 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search people in vault..."
              className="w-44 sm:w-56 pl-8 pr-3 py-1.5 rounded-full border border-stone-200 bg-[#fdfbf7] text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
            />
          </div>
          {!isPublicReadOnly && graph && (
            <>
              <select
                aria-label="Terminology Pack"
                value={graph.vault.terminology_pack}
                onChange={(e) => updateVaultSetting({ terminology_pack: e.target.value as TerminologyPackId })}
                className="px-2.5 py-1.5 rounded-md border border-stone-300 bg-white text-stone-800 text-xs"
              >
                <option value="hi-IN-north">North Hindi</option>
                <option value="hi-IN-bihari">Bihari / Bhojpuri</option>
                <option value="mr-IN">Marathi</option>
                <option value="gu-IN">Gujarati</option>
                <option value="ta-IN">Tamil</option>
                <option value="pa-IN">Punjabi</option>
                <option value="en-IN">Indian English</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  updateVaultSetting({
                    display_qualifier_mode:
                      graph.vault.display_qualifier_mode === 'SOCIAL_TITLE' ? 'DISTINGUISH_QUALIFIER' : 'SOCIAL_TITLE',
                  })
                }
                className="px-2.5 py-1.5 rounded-md border border-stone-300 bg-white text-stone-700 text-xs hover:border-stone-900 cursor-pointer"
                title="Toggle Social Title vs Distinguish Qualifier labels (e.g., Half-/Step-/Adopted)"
              >
                {graph.vault.display_qualifier_mode === 'SOCIAL_TITLE' ? 'Social Titles' : 'Distinguish Qualifiers'}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              setElderMode((v) => !v);
              if (!elderMode) setDrawerTab('VOICE');
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              elderMode
                ? 'bg-emerald-800 text-white border-emerald-800'
                : 'bg-amber-50 text-amber-950 border-amber-200 hover:border-amber-400'
            }`}
          >
            {elderMode ? 'Exit Elder Mode' : 'Elder Mode (60+)'}
          </button>

          <a
            href={`${API_BASE_URL}/v1/vaults/${vaultId}/gedcom/export`}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-stone-200 bg-white text-stone-800 text-xs font-semibold hover:border-emerald-700 hover:text-emerald-900"
          >
            <Download className="w-3.5 h-3.5" /> Export .gdz
          </a>

          <button
            type="button"
            onClick={() => window.print()}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-stone-200 bg-white text-stone-700 text-xs font-semibold hover:border-emerald-700 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print Chart
          </button>

          {!isPublicReadOnly && (
            <button
              type="button"
              onClick={() => setBillingOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-400 text-stone-950 text-xs font-bold hover:bg-amber-300 cursor-pointer shadow-xs"
            >
              <CreditCard className="w-3.5 h-3.5" />
              {billingStatus?.tier === 'HOUSEHOLD_VAULT' ? 'Household Plan' : 'Upgrade'}
            </button>
          )}
        </div>

        {/* Workspace View Switcher Row */}
        <div className="w-full flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'TREE', label: 'Canopy Tree' },
                { id: 'FAN_CHART', label: 'Fan Chart' },
                { id: 'COURTYARD', label: 'Family Courtyard' },
                { id: 'DIRECTORY', label: 'Directory' },
                { id: 'INSIGHTS', label: 'Insights' },
                { id: 'PATH_FINDER', label: 'Relationship Finder' },
                { id: 'DIAGNOSTICS', label: 'Pro Diagnostics' },
                { id: 'KEEPSAKE', label: 'Keepsake Book' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setWorkspaceMode(mode.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  workspaceMode === mode.id
                    ? 'bg-emerald-800 text-white shadow-2xs'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200/70'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {highlightedPathIds && (
            <button
              type="button"
              onClick={() => setHighlightedPathIds(null)}
              className="text-xs font-semibold px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 cursor-pointer"
            >
              Showing connection path ({highlightedPathIds.size} people) × Clear
            </button>
          )}
        </div>
      </div>

      {/* Notices */}
      {(notice || error) && (
        <div className="px-5 sm:px-8 pt-3">
          {notice && (
            <div className="px-4 py-2 rounded-md bg-stone-900 text-stone-100 text-xs flex items-center justify-between">
              <span>{notice}</span>
              <button type="button" onClick={() => setNotice(null)} className="cursor-pointer"><X className="w-3.5 h-3.5" /></button>
            </div>
          )}
          {error && (
            <div className="px-4 py-2 rounded-md bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
              <span>{error}</span>
              <button type="button" onClick={() => setError(null)} className="cursor-pointer"><X className="w-3.5 h-3.5" /></button>
            </div>
          )}
        </div>
      )}

      {/* Elder Mode Overlay */}
      {elderMode ? (
        <div className="max-w-3xl mx-auto w-full px-5 py-10 space-y-6">
          <div className="rounded-xl border border-stone-900 bg-white p-8 space-y-6">
            <div>
              <div className="font-mono-meta text-xs text-stone-500">ELDER MODE • ACCESSIBLE VOICE CAPTURE</div>
              <h2 className="font-display text-3xl text-stone-900 mt-1">Record or listen to a family memory</h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => {
                  setElderMode(false);
                  setDrawerTab('TIMELINE');
                }}
                className="min-h-[84px] rounded-lg border border-stone-900 bg-stone-50 text-stone-900 text-xl font-semibold flex items-center justify-center gap-3 hover:bg-stone-100 cursor-pointer"
              >
                <Volume2 className="w-6 h-6" /> Listen to Stories
              </button>
              <button
                type="button"
                disabled={isPublicReadOnly}
                onClick={() => (recording ? stopRecording() : setConsentOpen(true))}
                className={`min-h-[84px] rounded-lg text-white text-xl font-semibold flex items-center justify-center gap-3 disabled:opacity-40 cursor-pointer ${
                  recording ? 'bg-rose-700' : 'bg-stone-900 hover:bg-stone-800'
                }`}
              >
                {recording ? <Square className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                {recording ? 'Stop Recording' : 'Record a Story'}
              </button>
            </div>
            <div className="p-4 rounded-lg bg-[#faf8f4] border border-[#e4dfd7]">
              <div className="text-xs font-mono-meta text-stone-500">PROMPT</div>
              <div className="text-lg font-medium text-stone-900 mt-1">{selectedPrompt.text}</div>
            </div>
            {recordedUrl && (
              <div className="p-5 rounded-lg border border-stone-300 bg-[#fcfaf7] space-y-3">
                <div className="font-semibold text-stone-900">Listen back before saving</div>
                <audio controls src={recordedUrl} className="w-full" />
                <div className="flex gap-3">
                  <button type="button" onClick={saveRecordedMemory} className="min-h-[52px] px-5 rounded-md bg-stone-900 text-white font-semibold cursor-pointer">
                    Save Story
                  </button>
                  <button type="button" onClick={() => { setRecordedBlob(null); setRecordedUrl(null); }} className="min-h-[52px] px-5 rounded-md border border-stone-300 font-semibold cursor-pointer">
                    Discard
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Full-Height Split Main Workspace + Inspector Sidebar */
        <div className="flex-1 grid lg:grid-cols-12 min-h-[640px]">
          {/* Left: Switchable Canopy Tree / Directory / Insights / Path Finder */}
          <div className="lg:col-span-8 xl:col-span-9 relative pedigree-grid overflow-auto border-b lg:border-b-0 lg:border-r border-[#e4dfd7]">
            {graph && workspaceMode === 'DIRECTORY' && (
              <VaultDirectoryView
                persons={graph.persons}
                kinshipBadges={graph.kinshipBadges}
                onSelectAndFocus={(personId) => {
                  setSelectedPersonId(personId);
                  setWorkspaceMode('TREE');
                  setDrawerTab('INSPECTOR');
                }}
              />
            )}

            {graph && workspaceMode === 'INSIGHTS' && (
              <VaultInsightsView
                persons={graph.persons}
                relationships={graph.relationships}
                onFilterByCity={(city) => {
                  setSearchQuery(city);
                  setWorkspaceMode('TREE');
                }}
                onFocusPerson={(personId) => {
                  setSelectedPersonId(personId);
                  setWorkspaceMode('TREE');
                }}
              />
            )}

            {graph && workspaceMode === 'PATH_FINDER' && (
              <RelationshipPathFinder
                persons={graph.persons}
                relationships={graph.relationships}
                packId={graph.vault.terminology_pack}
                qualifierMode={graph.vault.display_qualifier_mode}
                onHighlightPath={(ids) => {
                  setHighlightedPathIds(ids);
                  setWorkspaceMode('TREE');
                }}
              />
            )}

            {graph && workspaceMode === 'FAN_CHART' && (
              <FanChartView
                persons={graph.persons}
                relationships={graph.relationships}
                anchorPersonId={anchorPersonId}
                onSelectPerson={(personId) => {
                  setSelectedPersonId(personId);
                  setDrawerTab('INSPECTOR');
                }}
                onOrderPoster={() => setBillingOpen(true)}
              />
            )}

            {graph && workspaceMode === 'COURTYARD' && (
              <CourtyardFeedView
                events={timeline?.events ?? []}
                voiceMemories={timeline?.voiceMemories ?? []}
                isPublicReadOnly={isPublicReadOnly}
                onPostMoment={async (title, description) => {
                  const targetPersonId = selectedPersonId || anchorPersonId || graph.persons[0]?.id;
                  if (!targetPersonId) return;
                  await apiFetch(`/v1/vaults/${vaultId}/events`, {
                    method: 'POST',
                    body: JSON.stringify({
                      person_id: targetPersonId,
                      event_type: 'CUSTOM',
                      title,
                      description: description || undefined,
                      event_date: new Date().toISOString().slice(0, 10),
                    }),
                  });
                  await loadWorkspace(anchorPersonId);
                  setNotice('Posted to Family Courtyard!');
                }}
                onRestorePhotoUpgrade={() => setBillingOpen(true)}
              />
            )}

            {graph && workspaceMode === 'DIAGNOSTICS' && (
              <TreeDiagnosticsView
                persons={graph.persons}
                relationships={graph.relationships}
                subscriptionTier={graph.vault.subscription_tier}
                onSelectPerson={(personId) => {
                  setSelectedPersonId(personId);
                  setWorkspaceMode('TREE');
                  setDrawerTab('INSPECTOR');
                }}
                onUpgrade={() => setBillingOpen(true)}
              />
            )}

            {graph && workspaceMode === 'KEEPSAKE' && (
              <KeepsakeBookView
                vaultId={vaultId}
                vaultName={graph.vault.name}
                persons={graph.persons}
                relationships={graph.relationships}
                voiceCount={timeline?.voiceMemories.length ?? 0}
                subscriptionTier={graph.vault.subscription_tier}
                onOrderBook={() => setBillingOpen(true)}
              />
            )}

            {graph && workspaceMode === 'TREE' && (
              <div
                className="relative origin-top-left"
                style={{
                  width: treeLayout.width,
                  height: treeLayout.height,
                  transform: `scale(${zoom})`,
                }}
              >
                {/* Stepped Orthogonal Connectors */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none">
                  {graph.relationships.map((rel) => {
                    const p1 = treeLayout.positions.get(rel.from_person_id);
                    const p2 = treeLayout.positions.get(rel.to_person_id);
                    if (!p1 || !p2) return null;
                    const x1 = p1.x + 108;
                    const y1 = p1.y + 44;
                    const x2 = p2.x + 108;
                    const y2 = p2.y + 44;
                    const midY = Math.round((y1 + y2) / 2);

                    const d =
                      rel.graph_domain === 'PARTNERSHIP'
                        ? y1 === y2
                          ? `M ${x1} ${y1} H ${x2}`
                          : `M ${x1} ${y1} H ${Math.round((x1 + x2) / 2)} V ${y2} H ${x2}`
                        : `M ${x1} ${y1} V ${midY} H ${x2} V ${y2}`;

                    const stroke =
                      rel.graph_domain === 'PARTNERSHIP'
                        ? '#b45309'
                        : rel.graph_domain === 'LEGAL_SOCIAL'
                          ? '#047857'
                          : '#a8a29e';

                    return (
                      <path
                        key={rel.id}
                        d={d}
                        fill="none"
                        stroke={stroke}
                        strokeWidth={rel.graph_domain === 'PARTNERSHIP' ? 1.5 : 1.25}
                        strokeDasharray={rel.graph_domain === 'LEGAL_SOCIAL' ? '5 4' : undefined}
                      />
                    );
                  })}
                </svg>

                {/* Hairline Architectural Person Cards */}
                {graph.persons.map((person) => {
                  const pos = treeLayout.positions.get(person.id);
                  if (!pos) return null;
                  const badge = graph.kinshipBadges[person.id];
                  const isSelected = person.id === selectedPersonId;
                  const isAnchor = person.id === anchorPersonId;
                  const dimmed = matchedIds && !matchedIds.has(person.id);
                  const deva = person.names.find((n) => n.lang_script === 'hi-Deva')?.full_name;
                  const years =
                    person.birth_date || person.death_date
                      ? `${person.birth_date?.slice(0, 4) ?? '?'}–${person.death_date?.slice(0, 4) ?? ''}`
                      : '—';

                  return (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() => setSelectedPersonId(person.id)}
                      style={{ left: pos.x, top: pos.y }}
                      className={`absolute w-[216px] text-left rounded-2xl border p-3.5 transition-all cursor-pointer ${
                        dimmed ? 'opacity-25' : 'opacity-100'
                      } ${
                        isAnchor
                          ? isSelected
                            ? 'bg-gradient-to-br from-emerald-900 to-teal-900 text-white border-emerald-900 ring-2 ring-amber-400 shadow-lg z-10'
                            : 'bg-gradient-to-br from-emerald-900 to-teal-900 text-white border-emerald-900 shadow-md'
                          : isSelected
                            ? 'bg-white border-emerald-700 ring-2 ring-emerald-700/20 shadow-lg z-10'
                            : 'bg-white border-stone-200/90 hover:border-emerald-600/50 hover:shadow-md shadow-xs'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px]">
                        <span className={isAnchor ? 'text-emerald-200' : 'text-stone-400'}>{years}</span>
                        {isAnchor ? (
                          <span className="px-2 py-0.5 rounded-full bg-amber-400 text-stone-950 font-bold text-[9px]">
                            YOU · PIVOT
                          </span>
                        ) : badge ? (
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200/80 text-amber-900 font-semibold truncate max-w-[120px]">
                            {badge.primary.titleLatin}
                          </span>
                        ) : null}
                      </div>
                      <div className={`font-bold text-[13px] truncate mt-1.5 ${isAnchor ? 'text-white' : 'text-stone-900'}`}>
                        {person.display_name}
                      </div>
                      {deva && (
                        <div className={`text-[11px] truncate ${isAnchor ? 'text-emerald-100' : 'text-stone-500'}`}>
                          {deva}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Floating Bottom Canvas Bar */}
            <div className="sticky bottom-4 left-4 right-4 mx-auto w-fit flex items-center gap-2 rounded-lg border border-stone-300 bg-white/95 backdrop-blur px-3 py-1.5 shadow-md">
              <Search className="w-3.5 h-3.5 text-stone-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter graph..."
                className="w-36 text-xs bg-transparent focus:outline-none text-stone-800"
              />
              <span className="h-4 w-px bg-stone-200" />
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))}
                className="p-1 text-stone-600 hover:text-stone-900 cursor-pointer"
                aria-label="Zoom out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono-meta text-[11px] text-stone-600 w-9 text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.35, Number((z + 0.1).toFixed(2))))}
                className="p-1 text-stone-600 hover:text-stone-900 cursor-pointer"
                aria-label="Zoom in"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Right: Docked Inspector Sidebar */}
          <aside className="lg:col-span-4 xl:col-span-3 bg-white flex flex-col">
            {/* Warm Docked Drawer Tabs */}
            <div className="border-b border-stone-200/80 grid grid-cols-5 bg-[#fdfbf7]">
              {(
                [
                  { id: 'INSPECTOR', label: 'Profile' },
                  { id: 'TIMELINE', label: 'Timeline' },
                  { id: 'VOICE', label: 'Stories' },
                  { id: 'QUEUE', label: `Queue (${pendingQueueCount})` },
                  { id: 'EXPORT', label: 'Share' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDrawerTab(t.id)}
                  className={`px-1 py-3 text-[11px] font-semibold border-b-2 transition-colors text-center truncate cursor-pointer ${
                    drawerTab === t.id
                      ? 'border-emerald-800 text-emerald-900 bg-white'
                      : 'border-transparent text-stone-500 hover:text-stone-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="p-5 space-y-6 overflow-y-auto flex-1">
              {drawerTab === 'INSPECTOR' && selectedPerson && (
                <>
                  <div className="space-y-2">
                    <span className="inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-600">
                      {selectedPerson.living_status} • {selectedPerson.privacy_class}
                    </span>
                    <h2 className="text-2xl font-bold text-stone-900 leading-tight">
                      {selectedPerson.display_name}
                    </h2>
                    {selectedPerson.names.filter((n) => !n.is_primary).map((n, i) => (
                      <div key={i} className="text-xs text-stone-500">
                        {n.full_name} <span className="text-[11px] text-stone-400">({n.lang_script})</span>
                      </div>
                    ))}
                    {selectedPerson.hometown && (
                      <div className="text-xs text-stone-600 flex items-center gap-1.5 pt-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-700" /> {selectedPerson.hometown}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => pivotEgo(selectedPerson.id)}
                    className="w-full py-2.5 px-4 rounded-full bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900 shadow-xs cursor-pointer transition-colors"
                  >
                    See Family From {selectedPerson.display_name.split(' ')[0]}&apos;s Eyes
                  </button>

                  {selectedKinship && (
                    <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/70 to-white p-4 space-y-1.5">
                      <div className="text-[11px] font-bold text-amber-900">Relationship to Active Perspective</div>
                      <div className="text-2xl font-extrabold text-stone-900">{selectedKinship.primary.titleLatin}</div>
                      <div className="text-sm text-emerald-800 font-bold">{selectedKinship.primary.titleNative}</div>
                      <div className="text-xs text-stone-600">{selectedKinship.primary.explanation}</div>
                      {selectedKinship.alternates.length > 0 && (
                        <div className="text-[11px] text-stone-500 pt-1 border-t border-stone-200">
                          Alternate path: {selectedKinship.alternates.map((a) => a.titleLatin).join(', ')}
                        </div>
                      )}
                      {selectedKinship.primary.prompt && !isPublicReadOnly && (
                        <div className="pt-2 border-t border-stone-200 space-y-2">
                          <div className="text-xs font-medium text-stone-800">{selectedKinship.primary.prompt.question}</div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                resolveRelativeAge(
                                  selectedKinship.primary.prompt!.personAId,
                                  selectedKinship.primary.prompt!.personBId,
                                )
                              }
                              className="text-xs px-2.5 py-1 rounded bg-stone-900 text-white cursor-pointer"
                            >
                              Older
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                resolveRelativeAge(
                                  selectedKinship.primary.prompt!.personBId,
                                  selectedKinship.primary.prompt!.personAId,
                                )
                              }
                              className="text-xs px-2.5 py-1 rounded border border-stone-300 cursor-pointer"
                            >
                              Younger
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {!isPublicReadOnly ? (
                    <div className="space-y-4 pt-2 border-t border-stone-100">
                      <button
                        type="button"
                        onClick={createInvite}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-md border border-stone-300 text-xs font-medium text-stone-800 hover:border-stone-900 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" /> Invite via WhatsApp
                      </button>
                      {inviteUrl && (
                        <div className="p-2.5 rounded border border-stone-200 bg-stone-50 text-[11px] break-all">
                          {inviteUrl}
                        </div>
                      )}

                      <form onSubmit={updateSelectedPersonOcc} className="space-y-2 pt-2 border-t border-stone-100">
                        <div className="font-mono-meta text-[10px] text-stone-500">
                          OCC RECORD EDITOR (v{selectedPerson.version_id})
                        </div>
                        <input
                          value={editHometown}
                          onChange={(e) => setEditHometown(e.target.value)}
                          placeholder="Hometown / Village"
                          className="w-full border border-stone-300 rounded-md px-3 py-1.5 text-xs"
                        />
                        <input
                          type="date"
                          value={editBirthDate}
                          onChange={(e) => setEditBirthDate(e.target.value)}
                          className="w-full border border-stone-300 rounded-md px-3 py-1.5 text-xs"
                        />
                        <button type="submit" className="w-full py-1.5 rounded-md border border-stone-900 text-stone-900 text-xs font-medium hover:bg-stone-50 cursor-pointer">
                          Save Profile (OCC)
                        </button>
                      </form>

                      <form onSubmit={addRelationship} className="space-y-2 pt-2 border-t border-stone-100">
                        <div className="font-mono-meta text-[10px] text-stone-500">LINK EDGE FROM SELECTED</div>
                        <select
                          value={relType}
                          onChange={(e) => setRelType(e.target.value as typeof relType)}
                          className="w-full border border-stone-300 rounded-md px-2.5 py-1.5 text-xs bg-white"
                        >
                          <option value="BIO_PARENT_OF">Biological Parent Of</option>
                          <option value="ADOPTIVE_PARENT_OF">Adoptive Parent Of</option>
                          <option value="SPOUSE_OF">Spouse Of</option>
                        </select>
                        <select
                          value={relTargetId}
                          onChange={(e) => setRelTargetId(e.target.value)}
                          className="w-full border border-stone-300 rounded-md px-2.5 py-1.5 text-xs bg-white"
                        >
                          <option value="">Select target relative...</option>
                          {(graph?.persons ?? [])
                            .filter((p) => p.id !== selectedPerson.id)
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.display_name}
                              </option>
                            ))}
                        </select>
                        <button type="submit" className="w-full py-1.5 rounded-md bg-stone-900 text-white text-xs font-medium cursor-pointer">
                          Add Graph Edge
                        </button>
                      </form>

                      <form onSubmit={addRelative} className="space-y-2.5 pt-2 border-t border-stone-100">
                        <div className="font-mono-meta text-[10px] text-stone-500">ADD RELATIVE</div>
                        <input
                          value={newPersonName}
                          onChange={(e) => setNewPersonName(e.target.value)}
                          placeholder="Full Name (Latin)"
                          className="w-full border border-stone-300 rounded-md px-3 py-1.5 text-xs"
                        />
                        <input
                          value={newPersonDeva}
                          onChange={(e) => setNewPersonDeva(e.target.value)}
                          placeholder="Devanagari Name (optional)"
                          className="w-full border border-stone-300 rounded-md px-3 py-1.5 text-xs"
                        />
                        <div className="flex gap-2">
                          <select
                            value={newPersonGender}
                            onChange={(e) => setNewPersonGender(e.target.value as 'M' | 'F')}
                            className="border border-stone-300 rounded-md px-2 py-1.5 text-xs bg-white"
                          >
                            <option value="M">Male</option>
                            <option value="F">Female</option>
                          </select>
                          <button type="submit" className="flex-1 py-1.5 rounded-md bg-stone-900 text-white text-xs font-medium cursor-pointer">
                            Add Node
                          </button>
                        </div>
                      </form>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-lg border border-stone-200 bg-[#faf8f4] text-xs text-stone-600 space-y-2">
                      <p>Viewing public historical archive in read-only mode. Select any relative on the left to pivot kinship titles.</p>
                      <Link href="/onboarding" className="inline-block font-semibold text-stone-900 underline">
                        Create your private family vault →
                      </Link>
                    </div>
                  )}
                </>
              )}

              {drawerTab === 'TIMELINE' && timeline && (
                <div className="space-y-4">
                  <div className="font-mono-meta text-[10px] text-stone-500">CHRONOLOGICAL TIMELINE</div>
                  {timeline.events.length === 0 ? (
                    <p className="text-xs text-stone-500">No milestones recorded in this view.</p>
                  ) : (
                    timeline.events.map((ev) => (
                      <div key={ev.id} className="border-l border-stone-300 pl-3 py-0.5 space-y-0.5">
                        <div className="font-mono-meta text-[10px] text-stone-400">{ev.event_date ?? 'Undated'}</div>
                        <div className="font-semibold text-xs text-stone-900">{ev.title}</div>
                        {ev.description && <p className="text-xs text-stone-600">{ev.description}</p>}
                      </div>
                    ))
                  )}
                  {!isPublicReadOnly && (
                    <form onSubmit={addMilestone} className="space-y-2 pt-3 border-t border-stone-100">
                      <input value={milestoneTitle} onChange={(e) => setMilestoneTitle(e.target.value)} placeholder="Milestone title" className="w-full border border-stone-300 rounded-md px-3 py-1.5 text-xs" />
                      <input type="date" value={milestoneDate} onChange={(e) => setMilestoneDate(e.target.value)} className="w-full border border-stone-300 rounded-md px-3 py-1.5 text-xs" />
                      <button type="submit" className="w-full py-1.5 rounded-md bg-stone-900 text-white text-xs font-medium cursor-pointer">Pin Milestone</button>
                    </form>
                  )}
                </div>
              )}

              {drawerTab === 'VOICE' && (
                <div className="space-y-4">
                  <div className="font-mono-meta text-[10px] text-stone-500">OPUS 24KBPS VOICE CAPTURE</div>
                  <select
                    value={selectedPrompt.id}
                    onChange={(e) => setSelectedPrompt(VOICE_PROMPTS.find((p) => p.id === e.target.value) ?? VOICE_PROMPTS[0])}
                    className="w-full border border-stone-300 rounded-md px-2.5 py-2 text-xs bg-white"
                  >
                    {VOICE_PROMPTS.map((p) => (
                      <option key={p.id} value={p.id}>{p.text}</option>
                    ))}
                  </select>
                  <label className="flex items-center gap-2 text-xs text-stone-600">
                    <input type="checkbox" checked={cloudAiOptIn} onChange={(e) => setCloudAiOptIn(e.target.checked)} />
                    Enable Sarvam Saaras v4 transcription
                  </label>
                  <button
                    type="button"
                    disabled={isPublicReadOnly}
                    onClick={() => (recording ? stopRecording() : setConsentOpen(true))}
                    className="w-full py-2.5 rounded-md bg-stone-900 text-white text-xs font-medium disabled:opacity-40 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {recording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    {recording ? 'Stop Recording' : 'Record Story'}
                  </button>
                  {recordedUrl && (
                    <div className="space-y-2">
                      <audio controls src={recordedUrl} className="w-full" />
                      <button type="button" onClick={saveRecordedMemory} className="w-full py-2 rounded-md border border-stone-900 text-xs font-semibold cursor-pointer">
                        Upload to Vault
                      </button>
                    </div>
                  )}

                  {!isPublicReadOnly && (
                    <div className="p-3.5 rounded-2xl border border-amber-200 bg-amber-50/70 space-y-2">
                      <div className="text-[11px] font-bold text-amber-950">WEEKLY NO-LOGIN ELDER PROMPT LINK</div>
                      <p className="text-[11px] text-stone-600">
                        Generate a WhatsApp story link for {selectedPerson?.display_name ?? 'this relative'} — zero login required!
                      </p>
                      <button
                        type="button"
                        onClick={async () => {
                          const targetId = selectedPersonId || anchorPersonId || graph?.persons[0]?.id;
                          if (!targetId) return;
                          try {
                            const res = await apiFetch<{ share_url: string; whatsapp_message: string }>(
                              `/v1/vaults/${vaultId}/story-prompts`,
                              {
                                method: 'POST',
                                body: JSON.stringify({
                                  person_id: targetId,
                                  prompt_text: selectedPrompt.text,
                                  cadence: 'WEEKLY_SUNDAY',
                                }),
                              },
                            );
                            setStoryPromptShareUrl(res.share_url);
                            setStoryPromptWaText(res.whatsapp_message);
                            setNotice('No-login elder story link created!');
                          } catch (err) {
                            setError(err instanceof Error ? err.message : 'Could not create story prompt link');
                          }
                        }}
                        className="w-full py-2 rounded-full bg-amber-400 text-stone-950 text-xs font-bold hover:bg-amber-300 cursor-pointer"
                      >
                        Send Weekly Story Prompt
                      </button>
                      {storyPromptShareUrl && (
                        <div className="text-[10px] bg-white border border-amber-200 rounded-xl p-2 break-all space-y-1">
                          <div className="font-semibold text-emerald-900">{storyPromptShareUrl}</div>
                          {storyPromptWaText && (
                            <button
                              type="button"
                              onClick={() => navigator.clipboard?.writeText(storyPromptWaText)}
                              className="text-amber-800 underline font-semibold cursor-pointer"
                            >
                              Copy WhatsApp message
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                  {(timeline?.voiceMemories ?? []).map((vm) => (
                    <div key={vm.id} className="p-2.5 rounded border border-stone-200 flex items-center justify-between">
                      <div className="text-xs">
                        <div className="font-medium text-stone-900">{vm.person_name ?? 'Elder'}</div>
                        <div className="font-mono-meta text-[10px] text-stone-400">{vm.transcript_status}</div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/v1/vaults/${vaultId}/memories/${vm.id}/revoke`, { method: 'POST' });
                          await loadWorkspace(anchorPersonId);
                        }}
                        className="text-xs text-rose-700 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Revoke
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {drawerTab === 'QUEUE' && (
                <div className="space-y-3">
                  <div className="font-mono-meta text-[10px] text-stone-500">ASSERTIONS & CONFLICTS</div>
                  {assertions.length === 0 ? (
                    <p className="text-xs text-stone-500">Queue is clear.</p>
                  ) : (
                    assertions.map((a) => (
                      <div key={a.id} className="p-3 rounded-lg border border-stone-200 space-y-2">
                        <div className="flex items-center justify-between text-[10px] font-mono-meta">
                          <span className="font-semibold text-stone-900">{a.status}</span>
                          <span className="text-stone-400">{a.source_type}</span>
                        </div>
                        <div className="text-xs text-stone-700">{a.entity_type}: {a.field_name}</div>
                        {(a.status === 'DISPUTED' || a.status === 'PROPOSED') && (
                          <div className="flex gap-2">
                            <button type="button" onClick={() => reviewAssertion(a.id, 'ACCEPTED')} className="px-2.5 py-1 rounded bg-stone-900 text-white text-[11px] flex items-center gap-1 cursor-pointer">
                              <Check className="w-3 h-3" /> Approve
                            </button>
                            <button type="button" onClick={() => reviewAssertion(a.id, 'REJECTED')} className="px-2.5 py-1 rounded border border-stone-300 text-[11px] cursor-pointer">
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {drawerTab === 'EXPORT' && (
                <div className="space-y-5">
                  <div className="space-y-2">
                    <div className="font-mono-meta text-[10px] text-stone-500">GEDCOM 7.0 / 5.5.1 IMPORT</div>
                    <input type="file" accept=".ged,.gdz" disabled={isPublicReadOnly} onChange={handleGedcomUpload} className="text-xs w-full" />
                  </div>
                  <div className="space-y-2 pt-3 border-t border-stone-100">
                    <div className="font-mono-meta text-[10px] text-stone-500">DPDP RULE 14(4) SUCCESSOR</div>
                    <input value={successorName} onChange={(e) => setSuccessorName(e.target.value)} placeholder="Successor Name" className="w-full border border-stone-300 rounded-md px-3 py-1.5 text-xs" />
                    <input value={successorContact} onChange={(e) => setSuccessorContact(e.target.value)} placeholder="Contact" className="w-full border border-stone-300 rounded-md px-3 py-1.5 text-xs" />
                    <button
                      type="button"
                      disabled={isPublicReadOnly}
                      onClick={async () => {
                        await apiFetch(`/v1/vaults/${vaultId}/successor`, {
                          method: 'POST',
                          body: JSON.stringify({ successor_name: successorName, successor_contact: successorContact }),
                        });
                        setNotice('Vault Successor nominated.');
                      }}
                      className="w-full py-2 rounded-md bg-stone-900 text-white text-xs font-medium disabled:opacity-40 cursor-pointer"
                    >
                      Nominate Successor
                    </button>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-stone-100">
                    <div className="font-mono-meta text-[10px] text-stone-500">PRIVACY PORTABILITY & ERASURE</div>
                    <button
                      type="button"
                      onClick={triggerDsarExport}
                      className="w-full py-2 rounded-md border border-stone-300 text-stone-800 text-xs font-medium hover:border-stone-900 cursor-pointer"
                    >
                      Download DSAR JSON Export
                    </button>
                    {!isPublicReadOnly && selectedPerson && (
                      <button
                        type="button"
                        onClick={triggerErasure}
                        className="w-full py-2 rounded-md border border-rose-300 text-rose-800 text-xs font-medium hover:bg-rose-50 cursor-pointer"
                      >
                        Erase Selected Node ({selectedPerson.display_name.split(' ')[0]})
                      </button>
                    )}
                  </div>

                  {!isPublicReadOnly && members.length > 0 && (
                    <div className="space-y-2 pt-3 border-t border-stone-100">
                      <div className="font-mono-meta text-[10px] text-stone-500">VAULT STEWARDS & MEMBERS ({members.length})</div>
                      <div className="space-y-1.5">
                        {members.map((m) => (
                          <div key={m.id} className="flex items-center justify-between text-xs border border-stone-200 px-2.5 py-1.5 rounded">
                            <span className="font-medium text-stone-800 truncate">{m.display_name}</span>
                            <span className="font-mono-meta text-[10px] text-stone-500">{m.role} • {m.branch_scope}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {telemetry && (
                    <div className="space-y-1.5 pt-3 border-t border-stone-100">
                      <div className="font-mono-meta text-[10px] text-stone-500">TELEMETRY METRICS</div>
                      <pre className="text-[10px] bg-stone-50 border border-stone-200 p-2 rounded overflow-x-auto text-stone-700">
                        {JSON.stringify(telemetry, null, 2)}
                      </pre>
                    </div>
                  )}

                  {searchVariants.length > 1 && (
                    <div className="text-[11px] text-stone-500 pt-2 border-t border-stone-100">
                      Search variants: {searchVariants.join(', ')}
                    </div>
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {billingOpen && (
        <BillingUpgradeModal
          vaultId={vaultId}
          billing={billingStatus}
          onClose={() => setBillingOpen(false)}
        />
      )}

      {/* Pre-Recording Consent Modal */}
      {consentOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl border border-stone-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-semibold text-lg text-stone-900">All-Party Recording Consent</h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              Confirm everyone present consents to audio recording (CA Penal Code §632). No biometric voiceprints are stored.
            </p>
            <input
              value={participantsText}
              onChange={(e) => setParticipantsText(e.target.value)}
              className="w-full border border-stone-300 rounded-md px-3 py-2 text-xs"
            />
            <div className="flex gap-2">
              <button type="button" onClick={startOpusRecording} className="flex-1 py-2.5 rounded-md bg-stone-900 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer">
                <Play className="w-3.5 h-3.5" /> Start Recording
              </button>
              <button type="button" onClick={() => setConsentOpen(false)} className="px-4 py-2.5 rounded-md border border-stone-300 text-xs font-medium cursor-pointer">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
