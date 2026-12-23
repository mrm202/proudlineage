'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch, getStoredToken } from '@/lib/api';
import { ArrowUpRight, Lock, Users } from 'lucide-react';

interface UserVaultRow {
  id: string;
  name: string;
  graph_version: number;
  terminology_pack: string;
  role: string;
  subscription_tier: string;
}

export function HomeVaultHub() {
  const [myVaults, setMyVaults] = useState<UserVaultRow[]>([]);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setMyVaults([]);
      return;
    }
    apiFetch<{ vaults: UserVaultRow[] }>('/v1/vaults')
      .then((res) => setMyVaults(res.vaults ?? []))
      .catch(() => setMyVaults([]));
  }, []);

  if (myVaults.length === 0) {
    return null;
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-stone-900 flex items-center gap-2">
          <Users className="w-4 h-4 text-emerald-700" />
          Your Family Vaults
        </h2>
        <Link href="/onboarding" className="text-xs font-semibold text-emerald-800 hover:underline">
          + New Vault
        </Link>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {myVaults.map((v) => (
          <Link
            key={v.id}
            href={`/vault/${v.id}`}
            className="group rounded-2xl border border-stone-200 bg-white p-5 hover:border-emerald-700 hover:shadow-md transition-all flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-800">
                <span className="inline-flex items-center gap-1.5 bg-emerald-50 px-2.5 py-1 rounded-full">
                  <Lock className="w-3 h-3" /> Private Vault • {v.role}
                </span>
                <ArrowUpRight className="w-4 h-4 text-stone-400 group-hover:text-emerald-800" />
              </div>
              <h3 className="text-xl font-bold text-stone-900 mt-2.5 group-hover:text-emerald-900">{v.name}</h3>
            </div>
            <div className="text-xs text-stone-500 pt-2.5 border-t border-stone-100">
              v{v.graph_version} • {v.terminology_pack} • {v.subscription_tier}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
