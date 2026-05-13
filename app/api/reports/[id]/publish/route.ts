import { NextRequest, NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { nanoid } from 'nanoid';

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const idea = await prisma.idea.findFirst({
    where: { id, userId },
    select: { id: true, isPublic: true, shareToken: true },
  });

  if (!idea) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const newPublic = !idea.isPublic;
  const shareToken = newPublic ? (idea.shareToken || nanoid(10)) : idea.shareToken;

  await prisma.idea.update({
    where: { id },
    data: { isPublic: newPublic, shareToken },
  });

  return NextResponse.json({ is_public: newPublic, share_token: shareToken });
}
