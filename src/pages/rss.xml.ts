import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { listPublished } from '../lib/posts';
import { SITE } from '../lib/site';

export const GET: APIRoute = async () =>
  rss({
    title: SITE.name,
    description: SITE.writing,
    site: SITE.url,
    trailingSlash: false,
    items: (await listPublished(50)).map((post) => ({
      title: post.title,
      description: post.summary,
      pubDate: new Date(post.published_at),
      link: `/blog/${post.slug}`,
    })),
  });
