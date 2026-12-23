import { defineMiddleware } from 'astro:middleware';
import { isLoggedIn } from './lib/auth';

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' https: data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

export const onRequest = defineMiddleware(async (context, next) => {
  // Checks the matched route rather than the raw URL, so an oddly encoded path cannot skip it.
  const isAdmin = context.routePattern.startsWith('/admin');
  const needsLogin = isAdmin && context.routePattern !== '/admin/login';

  const response =
    needsLogin && !(await isLoggedIn(context.cookies))
      ? context.redirect('/admin/login')
      : await next();

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  // The dev server relies on inline scripts.
  if (import.meta.env.PROD) response.headers.set('Content-Security-Policy', CSP);
  if (isAdmin) {
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return response;
});
