'use client';

import { useState, useRef, useEffect, useCallback } from 'react';

interface EditableDocReaderProps {
  content: string;
  editedContent: string | undefined;
  onSave: (content: string) => void;
}

export function EditableDocReader({ content, editedContent, onSave }: EditableDocReaderProps) {
  const [isEditing, setIsEditing] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const handleSave = useCallback(() => {
    if (ref.current) {
      onSave(ref.current.innerHTML);
    }
    setIsEditing(false);
  }, [onSave]);

  const handleCancel = useCallback(() => {
    if (ref.current) {
      ref.current.innerHTML = editedContent ?? content;
    }
    setIsEditing(false);
  }, [content, editedContent]);

  useEffect(() => {
    if (!isEditing) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleCancel();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isEditing, handleCancel]);

  const ctrlBtnStyle = (primary: boolean): React.CSSProperties => ({
    padding: '6px 14px',
    borderRadius: 6,
    fontSize: 12,
    fontWeight: primary ? 600 : 400,
    border: primary ? 'none' : '1px solid var(--border2)',
    background: primary ? 'var(--accent)' : 'none',
    color: primary ? '#000' : 'var(--text2)',
    cursor: 'pointer',
    fontFamily: 'var(--font-body)',
  });

  return (
    <div style={{ position: 'relative' }}>
      <div style={{
        display: 'flex', justifyContent: 'flex-end', gap: 8,
        marginBottom: 12,
      }}>
        {isEditing ? (
          <>
            <button onClick={handleCancel} style={ctrlBtnStyle(false)}>取消</button>
            <button onClick={handleSave} style={ctrlBtnStyle(true)}>保存修改</button>
          </>
        ) : (
          <button onClick={() => setIsEditing(true)} style={ctrlBtnStyle(false)}>✎ 编辑</button>
        )}
      </div>

      <div
        ref={ref}
        className="doc-content"
        contentEditable={isEditing}
        suppressContentEditableWarning
        dangerouslySetInnerHTML={{ __html: editedContent ?? content }}
        style={{
          outline: isEditing ? '2px solid var(--accent)' : 'none',
          borderRadius: isEditing ? 8 : 0,
          padding: isEditing ? 16 : 0,
          transition: 'outline 0.15s, padding 0.15s',
        }}
      />
    </div>
  );
}
