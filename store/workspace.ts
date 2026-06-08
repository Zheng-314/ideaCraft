import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DocStatus } from '@/types/idealens';
import { localizeError } from '@/lib/utils/errors';

export interface DocState {
  status: DocStatus;
  content: string | null;
  errorMsg: string | null;
}

export interface SavedWorkspace {
  ideaText: string;
  docStates: Record<string, DocState>;
  editedDocs: Record<string, string>;
  progressPercent: number;
  savedAt: number;
}

interface WorkspaceStore {
  ideaId: string | null;
  ideaText: string;
  docStates: Record<string, DocState>;
  activeDocId: string | null;
  progressPercent: number;
  isGenerating: boolean;
  isComplete: boolean;
  savedWorkspaces: Record<string, SavedWorkspace>;
  _hasHydrated: boolean;

  initWorkspace: (ideaId: string, ideaText: string) => void;
  setDocGenerating: (docId: string) => void;
  setDocDone: (docId: string, content: string) => void;
  setDocError: (docId: string, errorMsg: string) => void;
  setActiveDoc: (docId: string | null) => void;
  setProgress: (percent: number) => void;
  markComplete: () => void;
  markPartialComplete: () => void;
  restoreWorkspace: (ideaId: string, saved: SavedWorkspace) => void;
  setHasHydrated: () => void;
  reset: () => void;
  editedDocs: Record<string, string>;
  setEditedDoc: (docId: string, content: string) => void;
}

const initialDocStates = (): Record<string, DocState> => ({
  overview: { status: 'pending', content: null, errorMsg: null },
  insight:  { status: 'pending', content: null, errorMsg: null },
  business: { status: 'pending', content: null, errorMsg: null },
  tech:     { status: 'pending', content: null, errorMsg: null },
  finance:  { status: 'pending', content: null, errorMsg: null },
});

export const useWorkspaceStore = create<WorkspaceStore>()(
  persist(
    (set, get) => ({
      ideaId: null,
      ideaText: '',
      docStates: initialDocStates(),
      activeDocId: null,
      progressPercent: 0,
      isGenerating: false,
      isComplete: false,
      savedWorkspaces: {},
      editedDocs: {},
      _hasHydrated: false,

      initWorkspace: (ideaId, ideaText) =>
        set({
          ideaId,
          ideaText,
          docStates: initialDocStates(),
          activeDocId: null,
          progressPercent: 0,
          isGenerating: true,
          isComplete: false,
          editedDocs: {},
        }),

      setDocGenerating: (docId) =>
        set((s) => ({
          docStates: {
            ...s.docStates,
            [docId]: { status: 'generating', content: null, errorMsg: null },
          },
        })),

      setDocDone: (docId, content) =>
        set((s) => ({
          docStates: {
            ...s.docStates,
            [docId]: { status: 'done', content, errorMsg: null },
          },
          // Auto-select overview page when first doc completes
          activeDocId: s.activeDocId ?? 'overview',
        })),

      setDocError: (docId, errorMsg) =>
        set((s) => ({
          docStates: {
            ...s.docStates,
            [docId]: { status: 'error', content: null, errorMsg: localizeError(errorMsg) },
          },
        })),

      setActiveDoc: (docId) => set({ activeDocId: docId }),

      setProgress: (percent) => set({ progressPercent: percent }),

      markComplete: () =>
        set((s) => ({
          isGenerating: false,
          isComplete: true,
          savedWorkspaces: s.ideaId
            ? {
                ...s.savedWorkspaces,
                [s.ideaId]: {
                  ideaText: s.ideaText,
                  docStates: s.docStates,
                  editedDocs: s.editedDocs,
                  progressPercent: 100,
                  savedAt: Date.now(),
                },
              }
            : s.savedWorkspaces,
        })),

      // 总览生成完毕但未生成全部报告（配额用尽时使用）
      markPartialComplete: () =>
        set((s) => ({
          isGenerating: false,
          savedWorkspaces: s.ideaId
            ? {
                ...s.savedWorkspaces,
                [s.ideaId]: {
                  ideaText: s.ideaText,
                  docStates: s.docStates,
                  editedDocs: s.editedDocs,
                  progressPercent: s.progressPercent,
                  savedAt: Date.now(),
                },
              }
            : s.savedWorkspaces,
        })),

      restoreWorkspace: (ideaId, saved) =>
        set({
          ideaId,
          ideaText: saved.ideaText,
          docStates: saved.docStates,
          editedDocs: saved.editedDocs || {},
          activeDocId: 'overview',
          progressPercent: saved.progressPercent,
          isGenerating: false,
          isComplete: true,
        }),

      setHasHydrated: () => set({ _hasHydrated: true }),

      reset: () =>
        set({
          ideaId: null,
          ideaText: '',
          docStates: initialDocStates(),
          activeDocId: null,
          progressPercent: 0,
          isGenerating: false,
          isComplete: false,
          editedDocs: {},
        }),

      setEditedDoc: (docId, content) =>
        set((s) => ({ editedDocs: { ...s.editedDocs, [docId]: content } })),
    }),
    {
      name: 'ideacraft-workspace',
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated();
      },
      partialize: (s) => ({
        ideaId: s.ideaId,
        ideaText: s.ideaText,
        docStates: s.docStates,
        activeDocId: s.activeDocId,
        progressPercent: s.progressPercent,
        isGenerating: s.isGenerating,
        isComplete: s.isComplete,
        savedWorkspaces: s.savedWorkspaces,
        editedDocs: s.editedDocs,
      }),
    }
  )
);
