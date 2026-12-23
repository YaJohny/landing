import { env } from 'cloudflare:workers';

export interface Post {
  id: number;
  slug: string;
  title: string;
  summary: string;
  body: string;
  tags: string;
  published: 0 | 1;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export type PublishedPost = Post & { published_at: string };
export type PostInput = Pick<Post, 'slug' | 'title' | 'summary' | 'body' | 'tags'>;

export const tagList = (tags: string) =>
  tags.split(',').map((t) => t.trim()).filter(Boolean);

export async function listPublished(limit = 500): Promise<PublishedPost[]> {
  const { results } = await env.DB.prepare(
    'SELECT * FROM posts WHERE published = 1 ORDER BY published_at DESC, id DESC LIMIT ?',
  )
    .bind(limit)
    .all<PublishedPost>();
  return results;
}

export const getPublished = (slug: string) =>
  env.DB.prepare('SELECT * FROM posts WHERE slug = ? AND published = 1')
    .bind(slug)
    .first<PublishedPost>();

export async function listAll(): Promise<Post[]> {
  const { results } = await env.DB.prepare(
    'SELECT * FROM posts ORDER BY published, updated_at DESC',
  ).all<Post>();
  return results;
}

export const getPost = (id: number) =>
  env.DB.prepare('SELECT * FROM posts WHERE id = ?').bind(id).first<Post>();

export async function slugTaken(slug: string, exceptId: number | null): Promise<boolean> {
  const row = await env.DB.prepare('SELECT id FROM posts WHERE slug = ? AND id IS NOT ?')
    .bind(slug, exceptId)
    .first();
  return row !== null;
}

/** Creates (id = null) or updates a post and returns its id. */
export async function savePost(
  id: number | null,
  p: PostInput,
  published: boolean,
): Promise<number> {
  const now = new Date().toISOString();
  const flag = published ? 1 : 0;
  if (id === null) {
    const row = await env.DB.prepare(
      `INSERT INTO posts (slug, title, summary, body, tags, published, published_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    )
      .bind(p.slug, p.title, p.summary, p.body, p.tags, flag, published ? now : null, now, now)
      .first<{ id: number }>();
    if (!row) throw new Error('Insert returned no id');
    return row.id;
  }
  // The first publish date is kept when a post is edited, or unpublished and published again.
  await env.DB.prepare(
    `UPDATE posts SET slug = ?, title = ?, summary = ?, body = ?, tags = ?, published = ?,
       published_at = CASE WHEN ? = 1 THEN COALESCE(published_at, ?) ELSE published_at END,
       updated_at = ?
     WHERE id = ?`,
  )
    .bind(p.slug, p.title, p.summary, p.body, p.tags, flag, flag, now, now, id)
    .run();
  return id;
}

export const deletePost = (id: number) =>
  env.DB.prepare('DELETE FROM posts WHERE id = ?').bind(id).run();
