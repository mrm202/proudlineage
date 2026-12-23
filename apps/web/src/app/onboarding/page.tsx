'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiFetch, getStoredToken, setStoredAuth } from '@/lib/api';
import { CheckCircle2, Shield, Sparkles } from 'lucide-react';

function OnboardingInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const chainParam = searchParams.get('chain') ?? '';

  const [step, setStep] = useState<'AUTH' | 'SEED'>('AUTH');
  useEffect(() => {
    if (getStoredToken()) {
      setStep('SEED');
      setStatusMsg('Signed in! Ready to create your new 3-generation Family Vault.');
    }
  }, []);
  const [phoneOrEmail, setPhoneOrEmail] = useState('+919810011001');
  const [otpRequested, setOtpRequested] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [displayName, setDisplayName] = useState('Aarav Sharma');
  const [birthYear, setBirthYear] = useState('1994');

  const [vaultName, setVaultName] = useState('Our Family Vault');
  const [fatherName, setFatherName] = useState('Rajesh Sharma');
  const [motherName, setMotherName] = useState('Kavita Sharma');
  const [uncleName, setUncleName] = useState('Ramesh Sharma');
  const [uncleOlderThanFather, setUncleOlderThanFather] = useState<'OLDER' | 'YOUNGER'>('OLDER');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const requestOtp = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const channel = phoneOrEmail.includes('@') ? 'EMAIL' : 'WHATSAPP';
      await apiFetch('/v1/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ destination: phoneOrEmail, channel }),
      });
      setOtpRequested(true);
      setStatusMsg(`Verification code dispatched via ${channel}.`);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Failed to request OTP');
    } finally {
      setBusy(false);
    }
  };

  const verifyOtp = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch<{ access_token: string; refresh_token: string }>('/v1/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({
          destination: phoneOrEmail,
          code: otpCode,
          display_name: displayName,
          birth_year: Number(birthYear),
          accepted_vault_contract: true,
        }),
      });
      setStoredAuth(res.access_token, res.refresh_token);
      setStep('SEED');
      setStatusMsg('Authenticated via passwordless OTP. Now build your 3-generation seed tree.');
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'OTP verification failed');
    } finally {
      setBusy(false);
    }
  };

  const createSeedVault = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const { vault } = await apiFetch<{ vault: { id: string } }>('/v1/vaults', {
        method: 'POST',
        body: JSON.stringify({ name: vaultName, terminology_pack: 'hi-IN-north', billing_market: 'IN' }),
      });

      const createPerson = (fullName: string, gender: 'M' | 'F') =>
        apiFetch<{ person: { id: string } }>(`/v1/vaults/${vault.id}/persons`, {
          method: 'POST',
          body: JSON.stringify({
            gender,
            living_status: 'LIVING',
            privacy_class: 'FAMILY_LIVING',
            names: [{ name_type: 'BIRTH', lang_script: 'en', full_name: fullName, is_primary: true }],
          }),
        });

      const [{ person: ego }, { person: father }, { person: mother }, { person: uncle }, { person: dada }] =
        await Promise.all([
          createPerson(displayName, 'M'),
          createPerson(fatherName, 'M'),
          createPerson(motherName, 'F'),
          createPerson(uncleName, 'M'),
          createPerson('Grandfather (Dada)', 'M'),
        ]);

      await Promise.all([
        apiFetch(`/v1/vaults/${vault.id}/relationships`, {
          method: 'POST',
          body: JSON.stringify({ graph_domain: 'BIO_PARENTAGE', rel_type: 'BIO_PARENT_OF', from_person_id: father.id, to_person_id: ego.id }),
        }),
        apiFetch(`/v1/vaults/${vault.id}/relationships`, {
          method: 'POST',
          body: JSON.stringify({ graph_domain: 'BIO_PARENTAGE', rel_type: 'BIO_PARENT_OF', from_person_id: mother.id, to_person_id: ego.id }),
        }),
        apiFetch(`/v1/vaults/${vault.id}/relationships`, {
          method: 'POST',
          body: JSON.stringify({ graph_domain: 'BIO_PARENTAGE', rel_type: 'BIO_PARENT_OF', from_person_id: dada.id, to_person_id: father.id }),
        }),
        apiFetch(`/v1/vaults/${vault.id}/relationships`, {
          method: 'POST',
          body: JSON.stringify({ graph_domain: 'BIO_PARENTAGE', rel_type: 'BIO_PARENT_OF', from_person_id: dada.id, to_person_id: uncle.id }),
        }),
        apiFetch(`/v1/vaults/${vault.id}/relative-age`, {
          method: 'POST',
          body: JSON.stringify({
            older_person_id: uncleOlderThanFather === 'OLDER' ? uncle.id : father.id,
            younger_person_id: uncleOlderThanFather === 'OLDER' ? father.id : uncle.id,
          }),
        }),
      ]);

      router.push(`/vault/${vault.id}`);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Could not create seed vault');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm p-6 sm:p-10">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
          <Sparkles className="w-3.5 h-3.5 text-amber-600" /> 7-Minute Family Setup
        </div>
        <h1 className="text-3xl font-extrabold text-stone-900 mt-3 tracking-tight">
          {step === 'AUTH' ? 'Welcome! Sign in with a 6-digit code' : 'Plant Your 3-Generation Seed Tree'}
        </h1>
        {chainParam && (
          <p className="mt-3 text-xs bg-stone-100 text-stone-800 border border-stone-200 px-3 py-2 font-mono">
            Pre-populated from Kinship Calculator path: <strong>{chainParam.replaceAll(',', ' → ')}</strong>
          </p>
        )}

        {statusMsg && (
          <div className="mt-4 text-xs bg-emerald-50 border border-emerald-200 text-emerald-900 px-3 py-2.5 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="mt-4 text-xs bg-red-50 border border-red-200 text-red-800 px-3 py-2.5">
            {errorMsg}
          </div>
        )}

        {step === 'AUTH' ? (
          <div className="mt-6 space-y-4">
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-stone-500">Your Name</label>
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1.5 w-full border border-stone-300 bg-[#fcfaf7] px-3 py-2 text-sm text-stone-900 focus:outline-none focus:border-stone-900"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-stone-500">WhatsApp Number or Email</label>
                <input
                  value={phoneOrEmail}
                  onChange={(e) => setPhoneOrEmail(e.target.value)}
                  className="mt-1.5 w-full border border-stone-300 bg-[#fcfaf7] px-3 py-2 text-sm text-stone-900 focus:outline-none focus:border-stone-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-stone-500">Birth Year (18+ Check)</label>
                <input
                  type="number"
                  value={birthYear}
                  onChange={(e) => setBirthYear(e.target.value)}
                  className="mt-1.5 w-full border border-stone-300 bg-[#fcfaf7] px-3 py-2 text-sm text-stone-900 focus:outline-none focus:border-stone-900"
                />
              </div>
            </div>

            {!otpRequested ? (
              <button
                type="button"
                disabled={busy}
                onClick={requestOtp}
                className="w-full py-3.5 rounded-full bg-emerald-800 text-white font-bold text-sm hover:bg-emerald-900 disabled:opacity-50 cursor-pointer shadow-sm transition-all"
              >
                Send Passwordless OTP
              </button>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700">6-Digit Verification Code</label>
                  <input
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="000000"
                    className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#fdfbf7] px-3.5 py-2.5 text-sm font-mono tracking-[0.25em] text-stone-900 focus:outline-none focus:border-emerald-700"
                  />
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={verifyOtp}
                  className="w-full py-3.5 rounded-full bg-amber-600 text-white font-bold text-sm hover:bg-amber-700 disabled:opacity-50 cursor-pointer shadow-sm transition-all"
                >
                  Verify &amp; Continue to Your Tree
                </button>
              </div>
            )}

            <p className="text-xs text-stone-500 flex items-center gap-1.5 pt-2 border-t border-stone-100">
              <Shield className="w-3.5 h-3.5 text-stone-400" /> Passwordless OTP / WebAuthn Passkeys. Accounts under 18 are blocked per DPDP Rule 10.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-stone-500">Family Vault Name</label>
              <input
                value={vaultName}
                onChange={(e) => setVaultName(e.target.value)}
                className="mt-1.5 w-full border border-stone-300 bg-[#fcfaf7] px-3 py-2 text-sm text-stone-900 focus:outline-none focus:border-stone-900"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-stone-500">Father</label>
                <input value={fatherName} onChange={(e) => setFatherName(e.target.value)} className="mt-1.5 w-full border border-stone-300 bg-[#fcfaf7] px-3 py-2 text-sm text-stone-900 focus:outline-none focus:border-stone-900" />
              </div>
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-stone-500">Mother</label>
                <input value={motherName} onChange={(e) => setMotherName(e.target.value)} className="mt-1.5 w-full border border-stone-300 bg-[#fcfaf7] px-3 py-2 text-sm text-stone-900 focus:outline-none focus:border-stone-900" />
              </div>
            </div>
            <div className="p-4 bg-[#fcfaf7] border border-stone-200 space-y-3">
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-stone-600">Father&apos;s Brother (Paternal Uncle)</label>
                <input value={uncleName} onChange={(e) => setUncleName(e.target.value)} className="mt-1.5 w-full border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:outline-none focus:border-stone-900" />
              </div>
              <div className="text-xs font-medium text-stone-700">
                Relative-Age Micro-Prompt: Is {uncleName} older or younger than {fatherName}?
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setUncleOlderThanFather('OLDER')}
                  className={`px-3 py-2.5 text-xs font-medium border cursor-pointer transition-colors ${
                    uncleOlderThanFather === 'OLDER' ? 'bg-stone-900 text-[#fcfaf7] border-stone-900' : 'bg-white text-stone-700 border-stone-300 hover:border-stone-500'
                  }`}
                >
                  Older → Resolves as Tau (ताऊ)
                </button>
                <button
                  type="button"
                  onClick={() => setUncleOlderThanFather('YOUNGER')}
                  className={`px-3 py-2.5 text-xs font-medium border cursor-pointer transition-colors ${
                    uncleOlderThanFather === 'YOUNGER' ? 'bg-stone-900 text-[#fcfaf7] border-stone-900' : 'bg-white text-stone-700 border-stone-300 hover:border-stone-500'
                  }`}
                >
                  Younger → Resolves as Chacha (चाचा)
                </button>
              </div>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={createSeedVault}
              className="w-full py-3.5 bg-stone-900 text-[#fcfaf7] font-medium text-sm hover:bg-stone-800 disabled:opacity-50 cursor-pointer transition-colors"
            >
              Create Private Family Vault
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<div className="max-w-2xl mx-auto p-10 text-sm text-slate-500">Loading onboarding...</div>}>
      <OnboardingInner />
    </Suspense>
  );
}
