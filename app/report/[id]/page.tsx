import { prisma } from '@/lib/db';
import { notFound } from 'next/navigation';
import { DOC_SCHEMA } from '@/lib/schemas/docs';
import { SafeHtml } from '@/components/SafeHtml';
import type { Metadata } from 'next';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const idea = await prisma.idea.findFirst({
    where: {
      isPublic: true,
      OR: [{ id }, { shareToken: id }],
    },
    select: { content: true },
  });

  return {
    title: idea ? `IdeaCraft 分析：${idea.content.slice(0, 60)}...` : 'IdeaCraft 分析报告',
  };
}

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const idea = await prisma.idea.findFirst({
    where: {
      isPublic: true,
      OR: [{ id }, { shareToken: id }],
    },
    select: { id: true, content: true, createdAt: true },
  });

  if (!idea) notFound();

  const docs = await prisma.document.findMany({
    where: { ideaId: idea.id, status: 'done' },
    select: { docType: true, content: true },
  });

  const docMap = Object.fromEntries(docs.map((d) => [d.docType, d.content]));

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <nav style={{ borderBottom: '1px solid var(--border)', height: 56, display: 'flex', alignItems: 'center', padding: '0 32px' }}>
        <a href="/" style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--text)', letterSpacing: '-0.5px', textDecoration: 'none' }}>
          Idea<span style={{ color: 'var(--accent)' }}>Craft</span>
        </a>
        <span style={{ marginLeft: 16, fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', padding: '3px 10px', background: 'var(--surface2)', borderRadius: 20 }}>
          公开报告
        </span>
      </nav>

      <div style={{ maxWidth: 800, margin: '0 auto', padding: '48px 32px 80px' }}>
        <div style={{ marginBottom: 48 }}>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', marginBottom: 12 }}>
            {new Date(idea.createdAt).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 28, lineHeight: 1.3, letterSpacing: '-0.5px' }}>
            {idea.content}
          </h1>
        </div>

        {DOC_SCHEMA.map((doc) => {
          const content = docMap[doc.id];
          if (!content) return null;
          return (
            <div key={doc.id} style={{ marginBottom: 56, paddingBottom: 56, borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: doc.color }} />
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', letterSpacing: '0.08em' }}>
                  {doc.num}
                </span>
              </div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, marginBottom: 6, letterSpacing: '-0.3px' }}>
                {doc.title}
              </h2>
              <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 24 }}>{doc.subtitle}</p>
              <SafeHtml html={content} className="doc-content" />
            </div>
          );
        })}
      </div>
    </div>
  );
}
