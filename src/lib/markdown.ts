import MarkdownIt from 'markdown-it';

// html: false escapes raw HTML, and markdown-it rejects javascript: links by default.
const md = new MarkdownIt({ html: false, linkify: true });

export const renderMarkdown = (source: string) => md.render(source);
