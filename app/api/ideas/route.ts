// app/api/ideas/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';

const FREE_MONTHLY_LIMIT = 3;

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

  // Check quota
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Reset quota if new month
  const now = new Date();
  const resetAt = new Date(user.monthResetAt);
  const isNewMonth = now.getFullYear() > resetAt.getFullYear() || now.getMonth() > resetAt.getMonth();

  if (isNewMonth) {
    await prisma.user.update({
      where: { id: userId },
      data: { analysesThisMonth: 0, monthResetAt: now },
    });
  }

  const used = isNewMonth ? 0 : user.analysesThisMonth;
  const limit = user.plan === 'pro' ? Infinity : FREE_MONTHLY_LIMIT;

  if (used >= limit) {
    return NextResponse.json(
      {
        error: 'quota_exceeded',
        message: `本月免费分析额度已用完（${used}/${limit}）`,
        used,
        limit,
      },
      { status: 402 }
    );
  }

  // Increment quota and create idea
  const idea = await prisma.idea.create({
    data: {
      userId,
      content: content.trim(),
      status: 'generating',
    },
  });

  await prisma.user.update({
    where: { id: userId },
    data: { analysesThisMonth: used + 1 },
  });

  return NextResponse.json({ id: idea.id, quota: { used: used + 1, limit } });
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
