import type { APIRoute } from 'astro';
import { renderMarkdown } from '../../lib/markdown';

export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  return new Response(renderMarkdown(String(form.get('body') ?? '')), {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
};
