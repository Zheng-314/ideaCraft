import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/server/storage';
import { getBetaToolEntitlements } from '@/lib/utils/entitlements';

export async function GET() {
  const user = await getCurrentUser();
  const betaTools = getBetaToolEntitlements(user?.subscription);
  return NextResponse.json({ betaTools });
}
