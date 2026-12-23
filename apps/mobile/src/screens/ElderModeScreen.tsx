import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Audio } from 'expo-av';

interface ElderModeScreenProps {
  onListenStories: () => void;
  onUploadMemory: (uri: string, durationMs: number, consentParticipants: string[]) => Promise<void>;
}

const OPUS_24KBPS_RECORDING_OPTIONS: Audio.RecordingOptions = {
  isMeteringEnabled: true,
  android: {
    extension: '.m4a',
    outputFormat: Audio.AndroidOutputFormat.MPEG_4,
    audioEncoder: Audio.AndroidAudioEncoder.AAC,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 24000,
  },
  ios: {
    extension: '.m4a',
    outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
    audioQuality: Audio.IOSAudioQuality.MEDIUM,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 24000,
  },
  web: {
    mimeType: 'audio/webm;codecs=opus',
    bitsPerSecond: 24000,
  },
};

export function ElderModeScreen({ onListenStories, onUploadMemory }: ElderModeScreenProps) {
  const [consentOpen, setConsentOpen] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [recordedUri, setRecordedUri] = useState<string | null>(null);
  const [durationMs, setDurationMs] = useState(0);
  const [waveformBars, setWaveformBars] = useState<number[]>([12, 18, 22, 14, 20, 16, 24, 15]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    return () => {
      if (recording) {
        recording.stopAndUnloadAsync().catch(() => {});
      }
    };
  }, [recording]);

  const startRecording = async () => {
    setConsentOpen(false);
    await Audio.requestPermissionsAsync();
    await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
    const rec = new Audio.Recording();
    await rec.prepareToRecordAsync(OPUS_24KBPS_RECORDING_OPTIONS);
    rec.setOnRecordingStatusUpdate((st) => {
      if (st.isRecording) {
        setDurationMs(st.durationMillis);
        const level = Math.max(8, Math.min(48, Math.round(((st.metering ?? -40) + 60) * 0.8)));
        setWaveformBars((prev) => [...prev.slice(-11), level]);
      }
    });
    await rec.startAsync();
    setRecording(rec);
  };

  const stopRecording = async () => {
    if (!recording) return;
    await recording.stopAndUnloadAsync();
    const uri = recording.getURI();
    setRecording(null);
    if (uri) setRecordedUri(uri);
  };

  const listenBack = async () => {
    if (!recordedUri) return;
    const { sound } = await Audio.Sound.createAsync({ uri: recordedUri });
    await sound.playAsync();
  };

  const saveMemory = async () => {
    if (!recordedUri) return;
    setSaving(true);
    try {
      await onUploadMemory(recordedUri, Math.max(2000, durationMs), ['Elder Storyteller']);
      setRecordedUri(null);
      setDurationMs(0);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text maxFontSizeMultiplier={2.0} style={styles.kicker}>
        ELDER MODE • VOICE FIRST
      </Text>
      <Text maxFontSizeMultiplier={2.0} style={styles.title}>
        Namaste! Preserve a family memory in your own voice.
      </Text>

      <View style={styles.promptCard}>
        <Text maxFontSizeMultiplier={2.0} style={styles.promptLabel}>
          Today&apos;s Story Prompt
        </Text>
        <Text maxFontSizeMultiplier={2.0} style={styles.promptBody}>
          How did Dada and Dadi meet, and what was your childhood home like?
        </Text>
      </View>

      {/* Minimum 56x56 dp touch targets, WCAG AA+ contrast, >=18sp typography */}
      <Pressable
        accessibilityRole="button"
        onPress={onListenStories}
        style={[styles.primaryBtn, styles.listenBtn]}
      >
        <Text maxFontSizeMultiplier={2.0} style={styles.listenBtnText}>
          Listen to Family Stories
        </Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        onPress={() => (recording ? stopRecording() : setConsentOpen(true))}
        style={[styles.primaryBtn, recording ? styles.stopBtn : styles.recordBtn]}
      >
        <Text maxFontSizeMultiplier={2.0} style={styles.recordBtnText}>
          {recording ? `Stop Recording (${Math.round(durationMs / 1000)}s)` : 'Record a Story'}
        </Text>
      </Pressable>

      {recording && (
        <View style={styles.waveRow}>
          {waveformBars.map((h, idx) => (
            <View key={idx} style={[styles.waveBar, { height: h }]} />
          ))}
        </View>
      )}

      {recordedUri && (
        <View style={styles.confirmBox}>
          <Text maxFontSizeMultiplier={2.0} style={styles.confirmTitle}>
            Listen back before saving
          </Text>
          <Pressable onPress={listenBack} style={styles.secondaryBtn}>
            <Text maxFontSizeMultiplier={2.0} style={styles.secondaryBtnText}>
              Play Back Recording
            </Text>
          </Pressable>
          <Pressable disabled={saving} onPress={saveMemory} style={[styles.primaryBtn, styles.saveBtn]}>
            <Text maxFontSizeMultiplier={2.0} style={styles.recordBtnText}>
              {saving ? 'Saving Safely...' : 'Save to Family Vault'}
            </Text>
          </Pressable>
        </View>
      )}

      {/* Mandatory Pre-Recording All-Party Consent Modal (CA Penal Code §632) */}
      <Modal visible={consentOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text maxFontSizeMultiplier={2.0} style={styles.confirmTitle}>
              All-Party Recording Consent
            </Text>
            <Text maxFontSizeMultiplier={2.0} style={styles.modalText}>
              Please confirm everyone speaking in this room consents to recording this story. No biometric voiceprint is ever stored.
            </Text>
            <Pressable onPress={startRecording} style={[styles.primaryBtn, styles.recordBtn]}>
              <Text maxFontSizeMultiplier={2.0} style={styles.recordBtnText}>
                Everyone Consents — Start
              </Text>
            </Pressable>
            <Pressable onPress={() => setConsentOpen(false)} style={styles.secondaryBtn}>
              <Text maxFontSizeMultiplier={2.0} style={styles.secondaryBtnText}>
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 18, backgroundColor: '#FAF7F2' },
  kicker: { fontSize: 16, fontWeight: '700', color: '#C2410C', letterSpacing: 1 },
  title: { fontSize: 26, fontWeight: '800', color: '#1E1B4B', lineHeight: 34 },
  promptCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 18, borderWidth: 2, borderColor: '#E7DFD3', gap: 6 },
  promptLabel: { fontSize: 18, fontWeight: '700', color: '#475569' },
  promptBody: { fontSize: 20, fontWeight: '600', color: '#1E1B4B', lineHeight: 28 },
  primaryBtn: { minHeight: 64, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 14 },
  listenBtn: { backgroundColor: '#EEF2FF', borderWidth: 2, borderColor: '#1E1B4B' },
  listenBtnText: { fontSize: 20, fontWeight: '800', color: '#1E1B4B' },
  recordBtn: { backgroundColor: '#C2410C' },
  stopBtn: { backgroundColor: '#B91C1C' },
  saveBtn: { backgroundColor: '#047857' },
  recordBtnText: { fontSize: 20, fontWeight: '800', color: '#FFFFFF' },
  waveRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 56 },
  waveBar: { width: 8, borderRadius: 4, backgroundColor: '#C2410C' },
  confirmBox: { backgroundColor: '#FFFBEB', borderRadius: 16, padding: 18, borderWidth: 2, borderColor: '#F59E0B', gap: 12 },
  confirmTitle: { fontSize: 22, fontWeight: '800', color: '#1E1B4B' },
  secondaryBtn: { minHeight: 56, borderRadius: 14, borderWidth: 2, borderColor: '#1E1B4B', backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  secondaryBtnText: { fontSize: 18, fontWeight: '700', color: '#1E1B4B' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 22, gap: 14 },
  modalText: { fontSize: 18, color: '#334155', lineHeight: 26 },
});
