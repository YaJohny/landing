import { defineMiddleware } from 'astro:middleware';
import { isLoggedIn } from './lib/auth';

/** Cloudflare Web Analytics is added to public pages by Cloudflare; admin pages stay without it. */
const contentSecurityPolicy = (isAdmin: boolean) => [
  "default-src 'self'",
  `script-src 'self'${isAdmin ? '' : ' https://static.cloudflareinsights.com'}`,
  `connect-src 'self'${isAdmin ? '' : ' https://cloudflareinsights.com'}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' https: data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

/** The https, non-www address to send this request to, or null if it is already there. */
function canonicalUrl(url: URL): string | null {
  if (!import.meta.env.PROD || ['localhost', '127.0.0.1'].includes(url.hostname)) return null;
  const target = new URL(url);
  target.protocol = 'https:';
  target.hostname = url.hostname.replace(/^www\./, '');
  return target.href === url.href ? null : target.href;
}

export const onRequest = defineMiddleware(async (context, next) => {
  const canonical = canonicalUrl(new URL(context.request.url));
  if (canonical) return context.redirect(canonical, 301);

  // Checks the matched route rather than the raw URL, so an oddly encoded path cannot skip it.
  const isAdmin = context.routePattern.startsWith('/admin');
  const needsLogin = isAdmin && context.routePattern !== '/admin/login';

  const response =
    needsLogin && !(await isLoggedIn(context.cookies))
      ? context.redirect('/admin/login')
      : await next();

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (import.meta.env.PROD) {
    response.headers.set('Strict-Transport-Security', 'max-age=31536000');
    // Not in development: the dev server relies on inline scripts.
    response.headers.set('Content-Security-Policy', contentSecurityPolicy(isAdmin));
  }
  if (isAdmin) {
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return response;
});
