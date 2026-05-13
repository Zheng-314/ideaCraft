import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';

export async function POST(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { content, documents } = await request.json();

  if (!content || typeof content !== 'string' || content.trim().length < 10) {
    return NextResponse.json({ error: 'Invalid content' }, { status: 400 });
  }

  if (!documents || typeof documents !== 'object') {
    return NextResponse.json({ error: 'Invalid documents' }, { status: 400 });
  }

  const idea = await prisma.idea.create({
    data: {
      userId,
      content: content.trim(),
      status: 'complete',
      documents: {
        create: Object.entries(documents)
          .filter(([, doc]) => doc && typeof doc === 'object' && 'content' in (doc as object))
          .map(([docType, doc]) => ({
            docType,
            content: (doc as { content: string }).content,
            status: 'done',
          })),
      },
    },
  });

  return NextResponse.json({ id: idea.id });
}
