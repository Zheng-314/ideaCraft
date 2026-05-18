import React from 'react';

export interface PendingChange {
  docId: string;
  original: string;
  replacement: string;
  label: string;
}

/**
 * Render HTML content with inline diff highlighting.
 * Wraps `original` text in red strikethrough, inserts `replacement` in green after it.
 */
export function renderDiffHtml(
  html: string,
  original: string,
  replacement: string,
): { __html: string; found: boolean } {
  if (!original || !html) return { __html: html, found: false };

  // Try direct match first
  let idx = html.indexOf(original);

  // Fallback: normalize whitespace and try again
  if (idx === -1) {
    const normalizedHtml = html.replace(/\s+/g, ' ');
    const normalizedOriginal = original.replace(/\s+/g, ' ');
    idx = normalizedHtml.indexOf(normalizedOriginal);
    if (idx !== -1) {
      // Map back to original HTML positions (approximate)
      // Just use normalized version for rendering
      const before = normalizedHtml.slice(0, idx);
      const after = normalizedHtml.slice(idx + normalizedOriginal.length);
      const highlighted = `${before}<span style="background:rgba(220,38,38,.08);text-decoration:line-through;color:#dc2626;border-radius:3px;padding:1px 2px">${normalizedOriginal}</span><span style="background:rgba(22,163,74,.08);color:#16a34a;border-radius:3px;padding:1px 2px">${replacement}</span>${after}`;
      return { __html: highlighted, found: true };
    }
  }

  if (idx === -1) return { __html: html, found: false };

  const before = html.slice(0, idx);
  const after = html.slice(idx + original.length);
  const highlighted =
    before +
    `<span style="background:rgba(220,38,38,.08);text-decoration:line-through;color:#dc2626;border-radius:3px;padding:1px 2px">${original}</span>` +
    `<span style="background:rgba(22,163,74,.08);color:#16a34a;border-radius:3px;padding:1px 2px">${replacement}</span>` +
    after;

  return { __html: highlighted, found: true };
}

/**
 * Diff preview component — shows old/new side by side for chat bubbles.
 */
export function DiffPreview({ original, replacement }: { original: string; replacement: string }) {
  // Show truncated snippet
  const snippet = original.length > 40 ? original.slice(0, 40) + '...' : original;
  const newSnippet = replacement.length > 40 ? replacement.slice(0, 40) + '...' : replacement;

  return React.createElement('div', {
    style: {
      display: 'flex', flexDirection: 'column', gap: 4, marginTop: 6,
      fontSize: 11, lineHeight: 1.5,
    },
  },
    React.createElement('div', {
      style: {
        padding: '4px 8px', borderRadius: 4,
        background: 'rgba(220,38,38,.06)', color: '#dc2626',
        textDecoration: 'line-through', opacity: 0.8,
      },
    }, snippet),
    React.createElement('div', {
      style: {
        padding: '4px 8px', borderRadius: 4,
        background: 'rgba(22,163,74,.06)', color: '#16a34a',
      },
    }, newSnippet),
  );
}
