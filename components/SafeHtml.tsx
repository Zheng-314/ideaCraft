'use client';

import DOMPurify from 'dompurify';

export function SafeHtml({ html, className }: { html: string; className?: string }) {
  const clean = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['h3', 'h4', 'h5', 'p', 'ul', 'ol', 'li', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'strong', 'em', 'span', 'div', 'br', 'a', 'blockquote'],
    ALLOWED_ATTR: ['class', 'href', 'target', 'rel'],
  });
  return <div className={className} dangerouslySetInnerHTML={{ __html: clean }} />;
}
