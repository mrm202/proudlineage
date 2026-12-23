'use client';

import React, { useState } from 'react';
import { apiFetch } from '@/lib/api';
import { ShieldAlert, CheckCircle2 } from 'lucide-react';

export default function TakedownPortalPage() {
  const [claimantName, setClaimantName] = useState('');
  const [claimantContact, setClaimantContact] = useState('');
  const [personId, setPersonId] = useState('');
  const [requestType, setRequestType] = useState<'SUPPRESS_PROFILE' | 'CRYPTOGRAPHIC_ERASURE' | 'MINOR_MEDIA_REMOVAL'>('SUPPRESS_PROFILE');
  const [notes, setNotes] = useState('');
  const [ticket, setTicket] = useState<{ id: string; status: string; sla_due_at: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiFetch<{ ticket: { id: string; status: string; sla_due_at: string } }>('/v1/takedown', {
        method: 'POST',
        body: JSON.stringify({
          claimant_name: claimantName,
          claimant_contact: claimantContact,
          person_id: personId.trim() || undefined,
          request_type: requestType,
          notes,
        }),
      });
      setTicket(res.ticket);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit takedown request');
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm p-6 sm:p-10 space-y-5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800">
          <ShieldAlert className="w-3.5 h-3.5" /> Remove First, Resolve Later — Privacy Portal
        </div>
        <h1 className="text-3xl font-extrabold text-stone-900 tracking-tight">Non-User Redaction &amp; Erasure Request</h1>
        <p className="text-sm text-stone-600 leading-relaxed">
          Any living person (registered or non-registered) can demand immediate profile suppression or cryptographic erasure.
          Acknowledged immediately (within 24h) and resolved within 72 hours per DPDP Rules 2025, GDPR Art. 14/17, and CCPA.
        </p>

        {ticket ? (
          <div className="p-4 bg-emerald-50 border border-emerald-200 space-y-1 text-sm text-emerald-950">
            <div className="font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> Ticket Acknowledged: <span className="font-mono text-xs">{ticket.id}</span>
            </div>
            <p className="text-xs font-mono text-emerald-800">Status: {ticket.status} • SLA Due: {new Date(ticket.sla_due_at).toLocaleString()}</p>
          </div>
        ) : (
          <form onSubmit={submitTicket} className="space-y-4">
            {error && <div className="text-xs text-red-800 bg-red-50 border border-red-200 p-3">{error}</div>}
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-stone-500">Your Full Name</label>
              <input required value={claimantName} onChange={(e) => setClaimantName(e.target.value)} className="mt-1.5 w-full border border-stone-300 bg-[#fcfaf7] px-3 py-2 text-sm text-stone-900 focus:outline-none focus:border-stone-900" />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-stone-500">Email or Phone for Verification</label>
              <input required value={claimantContact} onChange={(e) => setClaimantContact(e.target.value)} className="mt-1.5 w-full border border-stone-300 bg-[#fcfaf7] px-3 py-2 text-sm text-stone-900 focus:outline-none focus:border-stone-900" />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-stone-500">Request Type</label>
              <select value={requestType} onChange={(e) => setRequestType(e.target.value as typeof requestType)} className="mt-1.5 w-full border border-stone-300 bg-[#fcfaf7] px-3 py-2 text-sm text-stone-900 focus:outline-none focus:border-stone-900">
                <option value="SUPPRESS_PROFILE">Immediate Profile Suppression (Remove First)</option>
                <option value="CRYPTOGRAPHIC_ERASURE">Cryptographic Erasure + Structural Tombstone</option>
                <option value="MINOR_MEDIA_REMOVAL">Minor Profile / Media Removal</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-stone-500">Person ID (Optional if known)</label>
              <input value={personId} onChange={(e) => setPersonId(e.target.value)} placeholder="UUID" className="mt-1.5 w-full border border-stone-300 bg-[#fcfaf7] px-3 py-2 text-sm font-mono text-stone-900 focus:outline-none focus:border-stone-900" />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-stone-500">Details</label>
              <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1.5 w-full border border-stone-300 bg-[#fcfaf7] px-3 py-2 text-sm text-stone-900 focus:outline-none focus:border-stone-900" />
            </div>
            <button type="submit" className="w-full py-3 bg-red-800 text-white font-medium text-sm hover:bg-red-900 cursor-pointer transition-colors">
              Submit Immediate Redaction Ticket
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
