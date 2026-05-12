import { NextResponse } from 'next/server';
import { getCurrentUser, FREE_MONTHLY_LIMIT, isTrialExpired } from '@/lib/server/storage';
import { getBetaToolEntitlements } from '@/lib/utils/entitlements';

export async function GET() {
  const user = await getCurrentUser();
  const entitlements = getBetaToolEntitlements(user?.subscription);

  const used = user?.analysesThisMonth ?? 0;
  const limit = user?.subscription === 'pro' ? null : FREE_MONTHLY_LIMIT;

  return NextResponse.json({
    user: user
      ? {
          id: user.id,
          email: user.email,
          subscription: user.subscription,
          trialStart: user.trialStart,
          trialEnd: user.trialEnd,
          trialExpired: isTrialExpired(user),
        }
      : null,
    quota: user
      ? { used, limit, remaining: limit === null ? null : Math.max(0, limit - used) }
      : null,
    betaTools: entitlements,
  });
}
