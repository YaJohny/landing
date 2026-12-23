import type { APIRoute } from 'astro';
import { listPublished } from '../lib/posts';
import { SITE } from '../lib/site';

export const GET: APIRoute = async () => {
  const posts = await listPublished();
  // Slugs only contain a-z, 0-9 and "-", so nothing here needs XML escaping.
  const urls = [
    `<url><loc>${SITE.url}/</loc></url>`,
    `<url><loc>${SITE.url}/blog</loc></url>`,
    ...posts.map(
      (p) => `<url><loc>${SITE.url}/blog/${p.slug}</loc><lastmod>${p.updated_at}</lastmod></url>`,
    ),
  ];
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};
