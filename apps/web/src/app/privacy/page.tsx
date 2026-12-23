import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-8 py-12 space-y-6">
      <div className="bg-white rounded-3xl border border-stone-200/80 p-8 shadow-xs space-y-4">
        <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-900 text-xs font-bold">
          DPDP Act 2023 • GDPR Art. 14/17/20 • CCPA
        </span>
        <h1 className="text-3xl font-extrabold text-stone-900 tracking-tight">Privacy Policy</h1>
        <p className="text-sm text-stone-600 leading-relaxed">
          ProudLineage is built privacy-first: zero third-party ad SDKs, zero search-engine indexing of living relatives, and envelope AES-256-GCM encryption per Household Vault.
        </p>
        <h2 className="text-lg font-bold text-stone-900 pt-2">1. Zero Biometric Voiceprints &amp; AI Opt-Out</h2>
        <p className="text-sm text-stone-600 leading-relaxed">
          Voice recordings use explicit all-party consent attestation. Transcription is strictly opt-in and configures zero data-training retention with ASR providers. Users can revoke any voice recording and its extracted assertions in one tap.
        </p>
        <h2 className="text-lg font-bold text-stone-900 pt-2">2. Right to Suppression, Portability &amp; Cryptographic Erasure</h2>
        <p className="text-sm text-stone-600 leading-relaxed">
          Any living person can request immediate suppression or cryptographic erasure via the{' '}
          <Link href="/takedown" className="text-emerald-800 font-semibold underline">Remove-First Takedown Portal</Link>{' '}
          (24h acknowledgement / 72h resolution SLA). Stewards may also nominate a DPDP Rule 14(4) Vault Successor.
        </p>
      </div>
    </div>
  );
}
