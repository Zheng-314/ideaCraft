import { NextResponse } from 'next/server';
import { clearSessionCookie, getSessionUserId } from '@/lib/auth';
import { track } from '@/lib/analytics/track';

export async function POST() {
  const userId = await getSessionUserId().catch(() => null);
  await clearSessionCookie();
  track({ name: 'auth_logout', userId });
  return NextResponse.json({ success: true });
}
