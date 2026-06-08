import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { getBetaToolEntitlements } from '@/lib/utils/entitlements';
import { checkQuota } from '@/lib/utils/quota';

export async function GET() {
  const userId = await getSessionUserId();
  const user = userId ? await prisma.user.findUnique({ where: { id: userId }, select: { plan: true } }) : null;
  const betaTools = getBetaToolEntitlements(user?.plan as 'free' | 'pro' | undefined);

  let quota = null;
  if (userId) {
    const q = await checkQuota(userId);
    quota = {
      allowed: q.allowed,
      remaining: q.remaining,
      credits: q.credits,
      isPro: q.isPro,
    };
  }

  return NextResponse.json({ betaTools, quota });
}
