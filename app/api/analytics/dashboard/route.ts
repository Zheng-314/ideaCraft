import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? '').split(',').map(e => e.trim()).filter(Boolean);

export async function GET(request: NextRequest) {
  if (ADMIN_EMAILS.length === 0) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
  if (!user || !ADMIN_EMAILS.includes(user.email)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const PERIODS = [1, 3, 7, 30];

  // Total registered users
  const totalUsersResult = await prisma.$queryRaw<[{ total: bigint }]>`SELECT COUNT(*)::int AS total FROM "User"`;

  // Current + previous period funnel in one query
  const STEP_EVENTS = {
    visited: `name = 'page_view' AND props->>'page' = 'landing'`,
    registered: `name = 'auth_signup'`,
    analyzeStart: `name = 'analyze_start'`,
    analyzeDone: `name = 'analyze_done'`,
    exported: `name IN ('export_html', 'export_markdown')`,
  };

  const funnelRows = await prisma.$queryRawUnsafe<{
    period_days: number;
    visited: bigint; registered: bigint; analyze_start: bigint; analyze_done: bigint; exported: bigint;
    prev_visited: bigint; prev_registered: bigint; prev_analyze_start: bigint; prev_analyze_done: bigint; prev_exported: bigint;
  }[]>(`
    SELECT
      p.days::int AS period_days,
      COUNT(*) FILTER (WHERE ${STEP_EVENTS.visited} AND e."createdAt" >= NOW() - (p.days || ' days')::interval)::int AS visited,
      COUNT(*) FILTER (WHERE ${STEP_EVENTS.registered} AND e."createdAt" >= NOW() - (p.days || ' days')::interval)::int AS registered,
      COUNT(*) FILTER (WHERE ${STEP_EVENTS.analyzeStart} AND e."createdAt" >= NOW() - (p.days || ' days')::interval)::int AS analyze_start,
      COUNT(*) FILTER (WHERE ${STEP_EVENTS.analyzeDone} AND e."createdAt" >= NOW() - (p.days || ' days')::interval)::int AS analyze_done,
      COUNT(*) FILTER (WHERE ${STEP_EVENTS.exported} AND e."createdAt" >= NOW() - (p.days || ' days')::interval)::int AS exported,
      COUNT(*) FILTER (WHERE ${STEP_EVENTS.visited} AND e."createdAt" >= NOW() - (p.days * 2 || ' days')::interval AND e."createdAt" < NOW() - (p.days || ' days')::interval)::int AS prev_visited,
      COUNT(*) FILTER (WHERE ${STEP_EVENTS.registered} AND e."createdAt" >= NOW() - (p.days * 2 || ' days')::interval AND e."createdAt" < NOW() - (p.days || ' days')::interval)::int AS prev_registered,
      COUNT(*) FILTER (WHERE ${STEP_EVENTS.analyzeStart} AND e."createdAt" >= NOW() - (p.days * 2 || ' days')::interval AND e."createdAt" < NOW() - (p.days || ' days')::interval)::int AS prev_analyze_start,
      COUNT(*) FILTER (WHERE ${STEP_EVENTS.analyzeDone} AND e."createdAt" >= NOW() - (p.days * 2 || ' days')::interval AND e."createdAt" < NOW() - (p.days || ' days')::interval)::int AS prev_analyze_done,
      COUNT(*) FILTER (WHERE ${STEP_EVENTS.exported} AND e."createdAt" >= NOW() - (p.days * 2 || ' days')::interval AND e."createdAt" < NOW() - (p.days || ' days')::interval)::int AS prev_exported
    FROM "Event" e
    CROSS JOIN (SELECT unnest(ARRAY[1,3,7,30]) AS days) p
    WHERE e."createdAt" >= NOW() - INTERVAL '60 days'
    GROUP BY p.days
    ORDER BY p.days
  `);

  const funnelByPeriod: Record<number, {
    visited: number; registered: number; analyzeStart: number; analyzeDone: number; exported: number;
    prev: { visited: number; registered: number; analyzeStart: number; analyzeDone: number; exported: number };
  }> = {};

  for (const row of funnelRows) {
    funnelByPeriod[row.period_days] = {
      visited: Number(row.visited),
      registered: Number(row.registered),
      analyzeStart: Number(row.analyze_start),
      analyzeDone: Number(row.analyze_done),
      exported: Number(row.exported),
      prev: {
        visited: Number(row.prev_visited),
        registered: Number(row.prev_registered),
        analyzeStart: Number(row.prev_analyze_start),
        analyzeDone: Number(row.prev_analyze_done),
        exported: Number(row.prev_exported),
      },
    };
  }
  for (const d of PERIODS) {
    if (!funnelByPeriod[d]) {
      funnelByPeriod[d] = { visited: 0, registered: 0, analyzeStart: 0, analyzeDone: 0, exported: 0, prev: { visited: 0, registered: 0, analyzeStart: 0, analyzeDone: 0, exported: 0 } };
    }
  }

  // Daily counts for sparklines (30 days)
  const dailyRows = await prisma.$queryRaw<{ day: Date; name: string; cnt: bigint }[]>`
    SELECT DATE("createdAt") AS day, name, COUNT(*)::int AS cnt
    FROM "Event"
    WHERE name IN ('page_view', 'auth_signup', 'analyze_start', 'analyze_done', 'export_html', 'export_markdown')
      AND "createdAt" >= NOW() - INTERVAL '30 days'
    GROUP BY DATE("createdAt"), name
    ORDER BY day
  `;

  // Build daily sparkline data: array of { day, visited, registered, analyzeStart, analyzeDone, exported }
  const dayMap: Record<string, { visited: number; registered: number; analyzeStart: number; analyzeDone: number; exported: number }> = {};
  for (const r of dailyRows) {
    const key = r.day instanceof Date ? r.day.toISOString().split('T')[0] : String(r.day);
    if (!dayMap[key]) dayMap[key] = { visited: 0, registered: 0, analyzeStart: 0, analyzeDone: 0, exported: 0 };
    const n = Number(r.cnt);
    if (r.name === 'page_view') dayMap[key].visited += n;
    else if (r.name === 'auth_signup') dayMap[key].registered += n;
    else if (r.name === 'analyze_start') dayMap[key].analyzeStart += n;
    else if (r.name === 'analyze_done') dayMap[key].analyzeDone += n;
    else if (r.name === 'export_html' || r.name === 'export_markdown') dayMap[key].exported += n;
  }

  const daily = Object.entries(dayMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, v]) => ({ day, ...v }));

  return NextResponse.json({
    totalUsers: Number(totalUsersResult[0]?.total ?? 0),
    funnelByPeriod,
    daily,
  });
}
