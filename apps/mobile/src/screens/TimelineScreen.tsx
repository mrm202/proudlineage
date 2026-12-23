import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

interface TimelineItem {
  id: string;
  title: string;
  event_date: string | null;
  event_type: string;
  description: string | null;
}

export function TimelineScreen({ events }: { events: TimelineItem[] }) {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.header}>Living Family Timeline</Text>
      {events.length === 0 ? (
        <Text style={styles.empty}>No milestones pinned yet. Add births, marriages, or elder voice stories.</Text>
      ) : (
        events.map((ev) => (
          <View key={ev.id} style={styles.card}>
            <Text style={styles.meta}>
              {ev.event_date ?? 'Undated'} • {ev.event_type}
            </Text>
            <Text style={styles.title}>{ev.title}</Text>
            {ev.description && <Text style={styles.desc}>{ev.description}</Text>}
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  header: { fontSize: 20, fontWeight: '800', color: '#1E1B4B', marginBottom: 4 },
  empty: { fontSize: 14, color: '#64748B' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 14, borderLeftWidth: 4, borderLeftColor: '#C2410C', borderWidth: 1, borderColor: '#E7DFD3', gap: 4 },
  meta: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  title: { fontSize: 16, fontWeight: '700', color: '#1E1B4B' },
  desc: { fontSize: 13, color: '#334155' },
});
