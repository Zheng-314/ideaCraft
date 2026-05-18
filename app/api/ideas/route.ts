// app/api/ideas/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';
import { track } from '@/lib/analytics/track';

export async function POST(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: { content?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: '请求格式错误' }, { status: 400 });
  }

  const content = body.content;
  if (!content || typeof content !== 'string' || content.trim().length < 10) {
    return NextResponse.json({ error: '描述太短了' }, { status: 400 });
  }

  const idea = await prisma.idea.create({
    data: {
      userId,
      content: content.trim(),
      status: 'generating',
    },
  });

  track({ name: 'idea_created', props: { ideaId: idea.id, contentLength: content.trim().length }, userId });
  return NextResponse.json({ id: idea.id });
}

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const ideas = await prisma.idea.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      content: true,
      title: true,
      status: true,
      isPublic: true,
      shareToken: true,
      createdAt: true,
      updatedAt: true,
      documents: {
        select: { docType: true, status: true },
      },
    },
  });

  // Shape documents as Record for client compatibility
  const shaped = ideas.map(idea => ({
    ...idea,
    documents: Object.fromEntries(
      idea.documents.map(d => [d.docType, { docType: d.docType, status: d.status }])
    ),
    createdAt: idea.createdAt.toISOString(),
  }));

  return NextResponse.json(shaped);
}
