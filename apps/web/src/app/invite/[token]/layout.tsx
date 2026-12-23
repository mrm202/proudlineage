import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Private Family Invitation',
  robots: { index: false, follow: false, nocache: true },
};

export default function InviteNoIndexLayout({ children }: { children: React.ReactNode }) {
  return children;
}
