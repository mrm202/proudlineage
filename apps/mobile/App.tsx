import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import type {
  DisplayQualifierMode,
  Gender,
  GraphDomain,
  HistoricalStatus,
  RelationshipType,
  TerminologyPackId,
} from '@proudlineage/contracts';
import { resolveAllFromAnchor } from '@proudlineage/kinship-engine';
import { TreeCanvas } from './src/components/TreeCanvas';
import { AuthScreen } from './src/screens/AuthScreen';
import { ElderModeScreen } from './src/screens/ElderModeScreen';
import { TimelineScreen } from './src/screens/TimelineScreen';
import { cacheVaultGraph, flushOfflineMutations, readCachedVaultGraph } from './src/lib/offlineStore';

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000';
const DEFAULT_VAULT_ID = '20000000-0000-4000-8000-000000000001';

const queryClient = new QueryClient();

interface MobileGraphResponse {
  vault: {
    id: string;
    name: string;
    graph_version: number;
    terminology_pack?: TerminologyPackId;
    display_qualifier_mode?: DisplayQualifierMode;
  };
  persons: Array<{
    id: string;
    display_name: string;
    gender?: Gender;
    birth_date?: string | null;
    birth_order_ordinal?: number | null;
  }>;
  relationships: Array<{
    id: string;
    from_person_id: string;
    to_person_id: string;
    graph_domain: GraphDomain;
    rel_type?: RelationshipType;
    historical_status?: HistoricalStatus;
  }>;
  kinshipBadges: Record<string, { primary: { titleLatin: string } }>;
}

function ProudLineageMobileRoot() {
  const [tab, setTab] = useState<'TREE' | 'TIMELINE' | 'ELDER' | 'AUTH'>('TREE');
  const [focalPersonId, setFocalPersonId] = useState<string>('30000000-0000-4000-8000-000000000012');
  const [accessToken, setAccessToken] = useState<string>('');
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;
    flushOfflineMutations(API_URL, accessToken)
      .then((res) => {
        if (res.conflictsSavedAsDisputed > 0) {
          setSyncNotice(
            `Synced ${res.synced} edit(s); ${res.conflictsSavedAsDisputed} OCC conflict(s) saved to DISPUTED review queue.`,
          );
        } else if (res.synced > 0) {
          setSyncNotice(`Synced ${res.synced} queued offline edit(s).`);
        }
      })
      .catch(() => {});
  }, [accessToken]);

  const { data: graph } = useQuery<MobileGraphResponse | null>({
    queryKey: ['vault-graph', DEFAULT_VAULT_ID, focalPersonId, Boolean(accessToken)],
    queryFn: async () => {
      try {
        const endpoint = accessToken
          ? `${API_URL}/v1/vaults/${DEFAULT_VAULT_ID}/graph?anchorPersonId=${focalPersonId}`
          : `${API_URL}/v1/public/vaults/20000000-0000-4000-8000-000000000101/graph?anchorPersonId=${focalPersonId}`;
        const resp = await fetch(endpoint, {
          headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
        });
        if (resp.ok) {
          const json = (await resp.json()) as MobileGraphResponse;
          setIsOffline(false);
          await cacheVaultGraph(DEFAULT_VAULT_ID, json.vault.graph_version, json);
          return json;
        }
      } catch {
        // Offline fallback from SQLite local cache
      }
      setIsOffline(true);
      return readCachedVaultGraph<MobileGraphResponse>(DEFAULT_VAULT_ID);
    },
  });

  const { data: timeline } = useQuery<{
    events: Array<{ id: string; title: string; event_date: string | null; event_type: string; description: string | null }>;
  }>({
    queryKey: ['vault-timeline', DEFAULT_VAULT_ID, Boolean(accessToken)],
    queryFn: async () => {
      if (!accessToken) return { events: [] };
      const resp = await fetch(`${API_URL}/v1/vaults/${DEFAULT_VAULT_ID}/timeline`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!resp.ok) return { events: [] };
      return resp.json();
    },
  });

  // Always allow immediate offline zero-round-trip kinship recalculation when focal person changes
  const offlineOrLiveBadges = useMemo(() => {
    if (!graph) return {};
    if (!isOffline && graph.kinshipBadges) return graph.kinshipBadges;
    return resolveAllFromAnchor(
      {
        persons: graph.persons.map((p) => ({
          id: p.id,
          gender: p.gender ?? 'U',
          birth_date: p.birth_date ?? null,
          birth_order_ordinal: p.birth_order_ordinal ?? null,
          display_name: p.display_name,
        })),
        relationships: graph.relationships.map((r) => ({
          id: r.id,
          graph_domain: r.graph_domain,
          rel_type: r.rel_type ?? (r.graph_domain === 'PARTNERSHIP' ? 'SPOUSE_OF' : 'BIO_PARENT_OF'),
          from_person_id: r.from_person_id,
          to_person_id: r.to_person_id,
          historical_status: r.historical_status ?? 'ACTIVE',
        })),
        relativeAges: [],
      },
      focalPersonId,
      {
        terminologyPack: graph.vault.terminology_pack ?? 'hi-IN-north',
        displayQualifierMode: graph.vault.display_qualifier_mode ?? 'SOCIAL_TITLE',
      },
    );
  }, [graph, isOffline, focalPersonId]);

  const layoutPersons = (graph?.persons ?? []).map((p) => ({
    id: p.id,
    display_name: p.display_name,
    kinshipTitle: offlineOrLiveBadges?.[p.id]?.primary?.titleLatin ?? 'Relative',
  }));

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.brand}>ProudLineage</Text>
        <View style={styles.navRow}>
          {(['TREE', 'TIMELINE', 'ELDER', 'AUTH'] as const).map((t) => (
            <Pressable key={t} onPress={() => setTab(t)} style={[styles.navBtn, tab === t && styles.navBtnActive]}>
              <Text style={[styles.navText, tab === t && styles.navTextActive]}>
                {t === 'ELDER' ? 'Elder' : t === 'AUTH' ? (accessToken ? 'Account' : 'Sign In') : t}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {(isOffline || syncNotice) && (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>
            {syncNotice ?? 'Offline SQLite cache active — kinship badges calculated locally.'}
          </Text>
        </View>
      )}

      <View style={styles.body}>
        {tab === 'AUTH' && (
          <AuthScreen
            apiUrl={API_URL}
            onAuthenticated={(tok) => {
              setAccessToken(tok);
              setTab('TREE');
            }}
          />
        )}
        {tab === 'TREE' && (
          <TreeCanvas
            persons={layoutPersons}
            edges={graph?.relationships ?? []}
            focalPersonId={focalPersonId}
            onSelectPerson={(id) => setFocalPersonId(id)}
          />
        )}
        {tab === 'TIMELINE' && <TimelineScreen events={timeline?.events ?? []} />}
        {tab === 'ELDER' && (
          <ElderModeScreen
            onListenStories={() => setTab('TIMELINE')}
            onUploadMemory={async (uri, durationMs, participants) => {
              const presign = await fetch(`${API_URL}/v1/vaults/${DEFAULT_VAULT_ID}/memories/presign`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
                },
                body: JSON.stringify({
                  person_id: focalPersonId,
                  duration_ms: durationMs,
                  size_bytes: 32000,
                  codec: 'opus_24kbps_m4a',
                  all_party_consent_attested: true,
                  consent_participants: participants,
                  cloud_ai_opt_in: true,
                }),
              });
              if (!presign.ok) throw new Error('Could not presign R2 upload');
              const { memory, upload_url } = (await presign.json()) as {
                memory: { id: string };
                upload_url: string;
              };
              const fileResp = await fetch(uri);
              const blob = await fileResp.blob();
              await fetch(upload_url, { method: 'PUT', body: blob });
              await fetch(`${API_URL}/v1/vaults/${DEFAULT_VAULT_ID}/memories/${memory.id}/complete`, {
                method: 'POST',
                headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
              });
            }}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ProudLineageMobileRoot />
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FCFAF7' },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E4DFD7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: { fontSize: 18, fontWeight: '700', color: '#18181B' },
  navRow: { flexDirection: 'row', gap: 6 },
  navBtn: { paddingHorizontal: 10, paddingVertical: 6, borderWidth: 1, borderColor: '#E4DFD7', backgroundColor: '#FFFFFF' },
  navBtnActive: { backgroundColor: '#18181B', borderColor: '#18181B' },
  navText: { fontSize: 12, fontWeight: '600', color: '#57534E' },
  navTextActive: { color: '#FCFAF7' },
  banner: {
    backgroundColor: '#FFFBEB',
    borderBottomWidth: 1,
    borderBottomColor: '#FDE68A',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  bannerText: { fontSize: 12, color: '#92400E', fontWeight: '500' },
  body: { flex: 1, padding: 12 },
});
