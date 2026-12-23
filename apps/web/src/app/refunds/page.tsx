import Link from 'next/link';

export default function RefundsPage() {
  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-8 py-12 space-y-6">
      <div className="bg-white rounded-3xl border border-stone-200/80 p-8 shadow-xs space-y-4">
        <span className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-950 text-xs font-bold">
          Fair Billing &amp; Cancellation Policy
        </span>
        <h1 className="text-3xl font-extrabold text-stone-900 tracking-tight">Refund &amp; Cancellation Policy</h1>
        <p className="text-sm text-stone-600 leading-relaxed">
          Annual Household Vault subscriptions (₹1,999/yr India UPI or $89/yr Global NRI) carry no auto-renewal traps and may be cancelled directly inside any vault.
        </p>
        <h2 className="text-lg font-bold text-stone-900 pt-2">1. 14-Day Satisfaction Refund</h2>
        <p className="text-sm text-stone-600 leading-relaxed">
          New annual subscriptions are eligible for a full refund within 14 days of purchase. Metered AI transcription packs are refundable if unused.
        </p>
        <h2 className="text-lg font-bold text-stone-900 pt-2">2. Zero Lock-In After Cancellation</h2>
        <p className="text-sm text-stone-600 leading-relaxed">
          Cancelled vaults transition cleanly to permanent read-only custody so your family never loses access to photos, oral histories, or GEDCOM 7.0 (.gdz) exports.
        </p>
        <div className="pt-3 text-xs">
          <Link href="/terms" className="text-emerald-800 font-semibold hover:underline">Back to Terms</Link>
        </div>
      </div>
    </div>
  );
}
