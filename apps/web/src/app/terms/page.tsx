import Link from 'next/link';

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-8 py-12 space-y-6">
      <div className="bg-white rounded-3xl border border-stone-200/80 p-8 shadow-xs space-y-4">
        <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-900 text-xs font-bold">
          Legal &amp; Family Custody Terms
        </span>
        <h1 className="text-3xl font-extrabold text-stone-900 tracking-tight">Terms of Service</h1>
        <p className="text-sm text-stone-600 leading-relaxed">
          ProudLineage provides private, ad-free multi-generational family graph custody, regional kinship resolution, and oral history preservation tools.
        </p>
        <h2 className="text-lg font-bold text-stone-900 pt-2">1. Custody &amp; Permanent Read-Only Guarantee</h2>
        <p className="text-sm text-stone-600 leading-relaxed">
          You retain ownership of all genealogical assertions, voice recordings, and uploaded photographs. If an annual Household Vault plan is cancelled or expires, your vault enters permanent read-only mode with unrestricted GEDCOM 7.0 (.gdz) portability export.
        </p>
        <h2 className="text-lg font-bold text-stone-900 pt-2">2. Adult Accounts &amp; All-Party Voice Consent</h2>
        <p className="text-sm text-stone-600 leading-relaxed">
          Account holders must be at least 18 years old (DPDP Act 2023 Rule 10). Stewards recording oral history must confirm all-party consent before capture. Biometric speaker-embedding voiceprints are strictly prohibited.
        </p>
        <div className="pt-4 border-t border-stone-100 text-xs text-stone-500 flex gap-4">
          <Link href="/privacy" className="text-emerald-800 font-semibold hover:underline">Privacy Policy</Link>
          <Link href="/refunds" className="text-emerald-800 font-semibold hover:underline">Refund Policy</Link>
          <Link href="/takedown" className="text-emerald-800 font-semibold hover:underline">Redaction Portal</Link>
        </div>
      </div>
    </div>
  );
}
