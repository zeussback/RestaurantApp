import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Çeşme Operasyon Paneli',
    short_name: 'Operasyon',
    description: 'Plaj ve restoran canlı operasyon yönetim paneli',
    start_url: '/',
    display: 'standalone',
    background_color: '#FAFAF8',
    theme_color: '#0F4C81',
  };
}
