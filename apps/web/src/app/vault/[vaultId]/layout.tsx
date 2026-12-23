import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Private Family Vault',
  robots: { index: false, follow: false, nocache: true },
};

export default function VaultNoIndexLayout({ children }: { children: React.ReactNode }) {
  return children;
}
