// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

// https://astro.build/config
export default defineConfig({
  site: 'https://yajohny.com',
  // Pages render on request, so a post published in /admin is live immediately.
  output: 'server',
  adapter: cloudflare({ imageService: 'passthrough' }),
  // Admin sessions live in D1 (src/lib/auth.ts), so Astro's KV sessions are not needed.
  session: false,
  // Keep scripts and styles in files: the Content-Security-Policy blocks inline scripts.
  build: { inlineStylesheets: 'never' },
  vite: { build: { assetsInlineLimit: 0 } },
});
