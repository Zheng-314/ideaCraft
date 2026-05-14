'use client';

import { DocListItem } from './DocListItem';
import { DOC_SCHEMA } from '@/lib/schemas/docs';
import type { DocState } from '@/store/workspace';
import { useWorkspaceStore } from '@/store/workspace';

interface DocListProps {
  docStates: Record<string, DocState>;
  activeDocId: string | null;
  onSelect: (docId: string) => void;
  onRetry?: (docId: string) => void;
}

export function DocList({ docStates, activeDocId, onSelect, onRetry }: DocListProps) {
  const editedDocs = useWorkspaceStore((s) => s.editedDocs);

  return (
    <div style={{ padding: '6px 0' }}>
      {DOC_SCHEMA.map((doc, i) => {
        const state = docStates[doc.id] ?? { status: 'pending', content: null, errorMsg: null };
        const isOverview = doc.id === 'overview';

        return (
          <DocListItem
            key={doc.id}
            num={doc.num}
            title={doc.title}
            subtitle={doc.subtitle}
            color={doc.color}
            status={state.status as 'pending' | 'generating' | 'done' | 'error'}
            isActive={activeDocId === doc.id}
            isClickable={state.status === 'done' || state.status === 'error'}
            isEdited={!isOverview && !!editedDocs[doc.id]}
            index={i}
            onClick={() => onSelect(doc.id)}
            onRetry={state.status === 'error' && onRetry ? () => onRetry(doc.id) : undefined}
          />
        );
      })}
    </div>
  );
}
