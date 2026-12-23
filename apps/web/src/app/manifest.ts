import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ProudLineage — Family Trees, Indian Kinship & Voice Stories',
    short_name: 'ProudLineage',
    description:
      'Build private multi-generational family trees, resolve Indian kinship terms across 7 languages, and record elder oral history.',
    start_url: '/',
    display: 'standalone',
    background_color: '#fdfbf7',
    theme_color: '#065f46',
  };
}
