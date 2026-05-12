'use client';

import { DocListItem } from './DocListItem';
import { DOC_SCHEMA } from '@/lib/schemas/docs';
import type { DocState } from '@/store/workspace';
import { useWorkspaceStore } from '@/store/workspace';

interface DocListProps {
  docStates: Record<string, DocState>;
  activeDocId: string | null;
  onSelect: (docId: string) => void;
}

const OVERVIEW_ITEM = { id: 'overview', num: '00', title: '总览', subtitle: '结论 · 机会 · 挑战', color: 'var(--accent)' };
const ALL_ITEMS = [OVERVIEW_ITEM, ...DOC_SCHEMA];

export function DocList({ docStates, activeDocId, onSelect }: DocListProps) {
  const editedDocs = useWorkspaceStore((s) => s.editedDocs);
  const allDocsDone = DOC_SCHEMA.every((d) => docStates[d.id]?.status === 'done');
  const anyDone = DOC_SCHEMA.some((d) => docStates[d.id]?.status === 'done');

  return (
    <div style={{ padding: '6px 0' }}>
      {ALL_ITEMS.map((doc, i) => {
        const isOverview = doc.id === 'overview';
        const state = isOverview
          ? { status: anyDone ? 'done' : 'pending', content: null, errorMsg: null }
          : (docStates[doc.id] ?? { status: 'pending', content: null, errorMsg: null });
        const isClickable = isOverview ? anyDone : state.status === 'done';

        return (
          <DocListItem
            key={doc.id}
            num={doc.num}
            title={doc.title}
            subtitle={doc.subtitle}
            color={doc.color}
            status={state.status as 'pending' | 'generating' | 'done' | 'error'}
            isActive={activeDocId === doc.id}
            isClickable={isClickable}
            isEdited={!isOverview && !!editedDocs[doc.id]}
            index={i}
            onClick={() => onSelect(doc.id)}
          />
        );
      })}
    </div>
  );
}
