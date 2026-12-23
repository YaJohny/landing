// Adds preview, Ctrl+S, and a browser copy of unsaved text. The form also works without this.
const FIELDS = ['title', 'summary', 'slug', 'tags', 'body'] as const;
type Values = Record<(typeof FIELDS)[number], string>;

const form = document.querySelector<HTMLFormElement>('#editor')!;
const write = document.querySelector<HTMLElement>('#write')!;
const preview = document.querySelector<HTMLElement>('#preview')!;
const previewButton = form.querySelector<HTMLButtonElement>('[data-preview]')!;
const restoreBox = document.querySelector<HTMLElement>('#restore')!;

const field = (name: string) =>
  form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement;
const read = () => Object.fromEntries(FIELDS.map((n) => [n, field(n).value])) as Values;

const key = `draft:${form.dataset.key}`;
const initial = JSON.stringify(read());
let submitting = false;

// A successful save makes the browser copy obsolete, including the one kept for a new post.
if (form.dataset.saved === 'true') {
  localStorage.removeItem(key);
  if (sessionStorage.getItem('saving') === 'draft:new') localStorage.removeItem('draft:new');
  history.replaceState(null, '', location.pathname);
}
sessionStorage.removeItem('saving');

const stored = localStorage.getItem(key);
if (stored && stored !== initial && form.dataset.failed !== 'true') restoreBox.hidden = false;

restoreBox.querySelector('[data-restore]')!.addEventListener('click', () => {
  const values = JSON.parse(stored!) as Values;
  for (const name of FIELDS) field(name).value = values[name];
  restoreBox.hidden = true;
});
restoreBox.querySelector('[data-discard]')!.addEventListener('click', () => {
  localStorage.removeItem(key);
  restoreBox.hidden = true;
});

form.addEventListener('input', () => {
  restoreBox.hidden = true;
  localStorage.setItem(key, JSON.stringify(read()));
});

form.addEventListener('submit', () => {
  submitting = true;
  sessionStorage.setItem('saving', key);
});

addEventListener('beforeunload', (event) => {
  if (!submitting && JSON.stringify(read()) !== initial) event.preventDefault();
});

addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
    event.preventDefault();
    form.requestSubmit(form.querySelector<HTMLButtonElement>('button[value="save"]'));
  }
});

previewButton.hidden = false;
previewButton.addEventListener('click', async () => {
  if (!preview.hidden) {
    preview.hidden = true;
    write.hidden = false;
    previewButton.textContent = 'Preview';
    return;
  }
  const data = new FormData();
  data.set('body', field('body').value);
  const target = preview.querySelector('.prose')!;
  try {
    const response = await fetch('/admin/preview', { method: 'POST', body: data, redirect: 'error' });
    if (!response.ok) throw new Error(String(response.status));
    target.innerHTML = await response.text();
  } catch {
    target.textContent =
      'The preview did not load. If you were logged out, log in again in another tab. Your text is kept in this browser.';
  }
  preview.hidden = false;
  write.hidden = true;
  previewButton.textContent = 'Keep writing';
});
