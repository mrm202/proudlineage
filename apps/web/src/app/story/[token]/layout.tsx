import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Private Elder Story Capture',
  robots: { index: false, follow: false, nocache: true },
};

export default function StoryNoIndexLayout({ children }: { children: React.ReactNode }) {
  return children;
}
