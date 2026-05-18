// app/api/ideas/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';
import { track } from '@/lib/analytics/track';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const idea = await prisma.idea.findFirst({
    where: { id, userId },
    include: { documents: true },
  });

  if (!idea) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const shaped = {
    ...idea,
    documents: Object.fromEntries(
      idea.documents.map(d => [d.docType, { docType: d.docType, content: d.content, status: d.status }])
    ),
    createdAt: idea.createdAt.toISOString(),
  };

  return NextResponse.json(shaped);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: { title?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: '请求格式错误' }, { status: 400 });
  }

  const idea = await prisma.idea.updateMany({
    where: { id, userId },
    data: { title: body.title },
  });

  if (idea.count === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ success: true });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await prisma.idea.deleteMany({ where: { id, userId } });
  track({ name: 'idea_deleted', props: { ideaId: id }, userId });
  return NextResponse.json({ success: true });
}
