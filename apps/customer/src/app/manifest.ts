import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Mekan Misafir Uygulaması',
    short_name: 'Misafir',
    description: 'Plaj ve restoran dijital giriş, menü ve hesap uygulaması',
    start_url: '/',
    display: 'standalone',
    background_color: '#FAFAF8',
    theme_color: '#0F4C81',
  };
}
