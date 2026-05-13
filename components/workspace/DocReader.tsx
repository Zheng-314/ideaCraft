'use client';

import { SafeHtml } from '@/components/SafeHtml';

interface DocReaderProps {
  content: string;
}

export function DocReader({ content }: DocReaderProps) {
  return <SafeHtml html={content} className="doc-content" />;
}
