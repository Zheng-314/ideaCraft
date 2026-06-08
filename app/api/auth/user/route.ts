import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ user: null });

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      plan: true,
      analysesThisMonth: true,
      credits: true,
      subscriptionEndAt: true,
    },
  });

  if (!user) return NextResponse.json({ user: null });

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      subscription: user.plan,
      analysesThisMonth: user.analysesThisMonth,
      credits: user.credits,
      subscriptionEndAt: user.subscriptionEndAt?.toISOString() ?? null,
    },
  });
}
