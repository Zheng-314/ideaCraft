export type DocStatus = 'pending' | 'generating' | 'done' | 'error';

export interface DocState {
  status: DocStatus;
  content: string | null;
  errorMsg: string | null;
}

export interface IdeaWithDocs {
  id: string;
  content: string;
  title: string | null;
  status: 'generating' | 'complete' | 'error';
  is_public: boolean;
  share_token: string | null;
  created_at: string;
  documents: Array<{
    doc_type: string;
    content: string | null;
    status: string;
  }>;
}
