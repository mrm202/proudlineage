'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch, getStoredToken } from '@/lib/api';
import { ChevronDown, LogOut, User } from 'lucide-react';

interface VaultSummary {
  id: string;
  name: string;
  role: string;
}

export function AuthHeaderControl() {
  const [signedIn, setSignedIn] = useState(false);
  const [vaults, setVaults] = useState<VaultSummary[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setSignedIn(false);
      return;
    }
    setSignedIn(true);
    apiFetch<{ vaults: VaultSummary[] }>('/v1/vaults')
      .then((res) => setVaults(res.vaults ?? []))
      .catch(() => setVaults([]));
  }, []);

  const signOut = () => {
    window.localStorage.removeItem('pl_access_token');
    window.localStorage.removeItem('pl_refresh_token');
    setSignedIn(false);
    setVaults([]);
    setOpen(false);
    window.location.href = '/';
  };

  if (!signedIn) {
    return (
      <div className="flex items-center gap-2.5">
        <Link
          href="/onboarding"
          className="hidden sm:inline-flex items-center px-3.5 py-2 rounded-full border border-stone-200 bg-white text-stone-700 text-[13px] font-semibold hover:border-emerald-700 hover:text-emerald-900 transition-colors"
        >
          Sign In
        </Link>
        <Link
          href="/onboarding"
          className="px-4 py-2 rounded-full bg-emerald-800 text-white text-[13px] font-semibold hover:bg-emerald-900 shadow-sm transition-all"
        >
          Start Your Tree
        </Link>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-950 text-[13px] font-semibold hover:bg-emerald-100 cursor-pointer"
      >
        <User className="w-3.5 h-3.5 text-emerald-700" />
        <span>My Vaults ({vaults.length})</span>
        <ChevronDown className="w-3.5 h-3.5 opacity-60" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-stone-200 bg-white shadow-xl p-2 z-50 space-y-1">
          {vaults.length === 0 ? (
            <Link
              href="/onboarding"
              onClick={() => setOpen(false)}
              className="block px-3 py-2 rounded-xl text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
            >
              + Create Your First Family Vault
            </Link>
          ) : (
            vaults.map((v) => (
              <Link
                key={v.id}
                href={`/vault/${v.id}`}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between px-3 py-2 rounded-xl text-xs text-stone-800 hover:bg-emerald-50"
              >
                <span className="font-semibold truncate">{v.name}</span>
                <span className="text-[10px] font-semibold text-emerald-700 ml-2">{v.role}</span>
              </Link>
            ))
          )}
          <div className="border-t border-stone-100 pt-1">
            <button
              type="button"
              onClick={signOut}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
