import { NextRequest, NextResponse } from 'next/server';
import { track } from '@/lib/analytics/track';
import { getSessionUserId } from '@/lib/auth';

export async function POST(request: NextRequest) {
  const userId = await getSessionUserId().catch(() => null);
  const body = await request.json();
  const { events, sessionId } = body;

  if (!Array.isArray(events)) {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }

  for (const event of events) {
    if (event.name && typeof event.name === 'string') {
      track({ name: event.name, props: event.props, userId, sessionId });
    }
  }

  return NextResponse.json({ ok: true });
}
