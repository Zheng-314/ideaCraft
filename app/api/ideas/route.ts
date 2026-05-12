import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, createIdea, getIdeas, checkAndConsumeQuota } from '@/lib/server/storage';

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { content } = await request.json();

  if (!content || typeof content !== 'string' || content.trim().length < 10) {
    return NextResponse.json({ error: '描述太短了' }, { status: 400 });
  }

  const quota = checkAndConsumeQuota(user.id);
  if (!quota.allowed) {
    if (quota.trialExpired) {
      return NextResponse.json(
        {
          error: 'trial_expired',
          message: '试用期已结束，请订阅 Pro 继续使用。',
        },
        { status: 402 }
      );
    }
    return NextResponse.json(
      {
        error: 'quota_exceeded',
        message: `本月免费分析额度已用完（${quota.used}/${quota.limit}），升级到 Pro 解锁无限分析。`,
        used: quota.used,
        limit: quota.limit,
      },
      { status: 402 }
    );
  }

  const idea = createIdea(user.id, content.trim());

  return NextResponse.json({ id: idea.id, quota: { used: quota.used, limit: quota.limit } });
}

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const ideas = getIdeas(user.id);
  return NextResponse.json(ideas);
}