'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { Volume2, UserCheck, ShieldCheck } from 'lucide-react';

interface InvitePreview {
  id: string;
  vault_id: string;
  vault_name: string;
  inviter_name: string;
  target_person_name: string;
  role: string;
  branch_scope: string;
  voice_memory_id: string | null;
  voice_prompt: string | null;
  computed_kinship_preview?: {
    primary?: { titleLatin: string; titleNative: string; explanation: string };
  };
}

export default function InviteClaimPage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    apiFetch<{ preview: InvitePreview }>(`/v1/invites/${token}`)
      .then((res) => setPreview(res.preview))
      .catch((e) => setError(e instanceof Error ? e.message : 'Invite unavailable'));
  }, [token]);

  const claimNode = async () => {
    setClaiming(true);
    try {
      const res = await apiFetch<{ vault_id: string }>(`/v1/invites/${token}/claim`, { method: 'POST' });
      router.push(`/vault/${res.vault_id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign in first via Onboarding to claim your node.');
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white border border-stone-200 p-6 sm:p-10 space-y-5">
        <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-amber-800 block">
          Zero-Install Family Invite Preview
        </span>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>
        )}

        {preview && (
          <>
            <div>
              <h1 className="font-serif text-3xl text-stone-900 tracking-tight">
                {preview.inviter_name} invited you to {preview.vault_name}
              </h1>
              <p className="text-sm text-stone-600 mt-1.5">
                Pre-created profile: <strong className="text-stone-900">{preview.target_person_name}</strong> ({preview.role} • Scope: {preview.branch_scope})
              </p>
            </div>

            {preview.computed_kinship_preview?.primary && (
              <div className="p-4 bg-[#fcfaf7] border border-stone-200">
                <div className="text-[11px] font-mono uppercase tracking-wider text-stone-500">Computed Relationship</div>
                <div className="font-serif text-2xl text-stone-900 mt-1">
                  {preview.computed_kinship_preview.primary.titleLatin}{' '}
                  <span className="text-stone-500 font-sans text-base">({preview.computed_kinship_preview.primary.titleNative})</span>
                </div>
                <div className="text-xs text-stone-600 mt-1">
                  {preview.computed_kinship_preview.primary.explanation}
                </div>
              </div>
            )}

            {preview.voice_memory_id && (
              <div className="p-4 bg-[#fcfaf7] border border-amber-200 flex items-center gap-3">
                <Volume2 className="w-5 h-5 text-amber-800 shrink-0" />
                <div>
                  <div className="text-sm font-medium text-stone-900">Consented Elder Voice Memory Included</div>
                  <div className="text-xs text-stone-600">{preview.voice_prompt ?? 'Tap to listen before registering.'}</div>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                disabled={claiming}
                onClick={claimNode}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 bg-stone-900 text-[#fcfaf7] font-medium text-sm hover:bg-stone-800 cursor-pointer transition-colors"
              >
                <UserCheck className="w-4 h-4" /> Claim My Profile
              </button>
              <Link
                href="/onboarding"
                className="inline-flex items-center justify-center py-3 px-4 border border-stone-300 text-sm font-medium text-stone-700 hover:border-stone-900 hover:text-stone-900 transition-colors"
              >
                Verify via WhatsApp OTP
              </Link>
            </div>

            <p className="text-xs text-stone-500 flex items-center gap-1.5 pt-2 border-t border-stone-100">
              <ShieldCheck className="w-4 h-4 text-stone-400" /> Private invite-only vault. Zero ads, zero public search indexing.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
