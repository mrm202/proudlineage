import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/kinship', '/kinship/', '/search', '/privacy', '/terms', '/refunds', '/takedown'],
        disallow: ['/vault/', '/invite/', '/story/', '/onboarding', '/api/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
