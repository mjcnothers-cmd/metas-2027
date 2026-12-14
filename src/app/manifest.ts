import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Metas 2027',
    short_name: 'Metas 2027',
    description: 'Gestão pessoal de objetivos, finanças, hábitos e projetos.',
    start_url: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#161618',
    theme_color: '#161618',
    lang: 'pt-PT',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
