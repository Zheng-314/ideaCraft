import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { getBetaToolEntitlements } from '@/lib/utils/entitlements';

export async function GET() {
  const userId = await getSessionUserId();
  const user = userId ? await prisma.user.findUnique({ where: { id: userId }, select: { plan: true } }) : null;
  const betaTools = getBetaToolEntitlements(user?.plan as 'free' | 'pro' | undefined);
  return NextResponse.json({ betaTools });
}
