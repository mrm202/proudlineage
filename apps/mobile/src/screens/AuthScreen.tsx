import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

interface AuthScreenProps {
  apiUrl: string;
  onAuthenticated: (token: string) => void;
}

export function AuthScreen({ apiUrl, onAuthenticated }: AuthScreenProps) {
  const [displayName, setDisplayName] = useState('Family Member');
  const [destination, setDestination] = useState('+919810011001');
  const [birthYear, setBirthYear] = useState('1990');
  const [otpRequested, setOtpRequested] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const requestOtp = async () => {
    setBusy(true);
    setError(null);
    try {
      const channel = destination.includes('@') ? 'EMAIL' : 'WHATSAPP';
      const resp = await fetch(`${apiUrl}/v1/auth/otp/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ destination: destination.trim(), channel }),
      });
      if (!resp.ok) throw new Error('Failed to send OTP');
      setOtpRequested(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'OTP dispatch error');
    } finally {
      setBusy(false);
    }
  };

  const verifyOtp = async () => {
    setBusy(true);
    setError(null);
    try {
      const resp = await fetch(`${apiUrl}/v1/auth/otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destination: destination.trim(),
          code: code.trim(),
          display_name: displayName.trim(),
          birth_year: Number(birthYear),
          accepted_vault_contract: true,
        }),
      });
      const json = (await resp.json()) as { access_token?: string; message?: string };
      if (!resp.ok || !json.access_token) throw new Error(json.message ?? 'Invalid verification code');
      onAuthenticated(json.access_token);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Verification failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.kicker}>PASSWORDLESS VAULT ACCESS</Text>
      <Text style={styles.title}>Sign in with WhatsApp or Email OTP</Text>
      {error && <Text style={styles.error}>{error}</Text>}

      <Text style={styles.label}>Your Name</Text>
      <TextInput value={displayName} onChangeText={setDisplayName} style={styles.input} />

      <Text style={styles.label}>WhatsApp (+E.164) or Email</Text>
      <TextInput value={destination} onChangeText={setDestination} style={styles.input} />

      <Text style={styles.label}>Birth Year (18+ Check)</Text>
      <TextInput value={birthYear} onChangeText={setBirthYear} keyboardType="numeric" style={styles.input} />

      {!otpRequested ? (
        <Pressable disabled={busy} onPress={requestOtp} style={styles.primaryBtn}>
          <Text style={styles.primaryBtnText}>{busy ? 'Sending...' : 'Send Passwordless OTP'}</Text>
        </Pressable>
      ) : (
        <View style={styles.otpBox}>
          <Text style={styles.label}>6-Digit Code</Text>
          <TextInput value={code} onChangeText={setCode} keyboardType="numeric" maxLength={6} style={styles.input} />
          <Pressable disabled={busy} onPress={verifyOtp} style={styles.verifyBtn}>
            <Text style={styles.primaryBtnText}>{busy ? 'Verifying...' : 'Verify & Unlock Vault'}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4DFD7', padding: 18, gap: 8 },
  kicker: { fontSize: 10, fontWeight: '700', letterSpacing: 1.5, color: '#9A3412' },
  title: { fontSize: 20, fontWeight: '700', color: '#18181B', marginBottom: 6 },
  label: { fontSize: 12, fontWeight: '600', color: '#57534E', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#D6D3D1',
    backgroundColor: '#FCFAF7',
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 14,
    color: '#18181B',
  },
  error: { backgroundColor: '#FEF2F2', borderColor: '#FECACA', borderWidth: 1, color: '#991B1B', padding: 8, fontSize: 12 },
  otpBox: { gap: 8, marginTop: 6 },
  primaryBtn: { backgroundColor: '#18181B', paddingVertical: 12, alignItems: 'center', marginTop: 8 },
  verifyBtn: { backgroundColor: '#9A3412', paddingVertical: 12, alignItems: 'center', marginTop: 6 },
  primaryBtnText: { color: '#FCFAF7', fontSize: 14, fontWeight: '600' },
});
