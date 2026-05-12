import { NextResponse } from 'next/server';
import { getCurrentUser, isTrialExpired } from '@/lib/server/storage';

export async function GET() {
  const user = await getCurrentUser();

  if (user) {
    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        subscription: user.subscription,
        trialStart: user.trialStart,
        trialEnd: user.trialEnd,
        trialExpired: isTrialExpired(user),
      },
    });
  }

  return NextResponse.json({ user: null });
}
