import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://araknet.tech';
  const pages = [
    '',
    '/tools',
    '/tools/garment-order-delay-risk-checker',
    '/about',
    '/contact',
    '/disclaimer',
    '/privacy',
    '/terms',
  ];
  return pages.map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: path === '' || path === '/tools' ? 'weekly' : 'monthly',
    priority: path === '' ? 1 : 0.8,
  }));
}
