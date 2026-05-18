import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? '').split(',').map(e => e.trim()).filter(Boolean);

export async function POST(request: NextRequest) {
  if (ADMIN_EMAILS.length === 0) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
  if (!user || !ADMIN_EMAILS.includes(user.email)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const targets = {
    visited: body.visited ?? 476,
    analyzeStart: body.analyzeStart ?? 640,
    analyzeDone: body.analyzeDone ?? 600,
    exported: body.exported ?? 105,
  };

  // Build event list with randomized timestamps across last 30 days
  interface SeedEvent {
    name: string;
    props: Record<string, unknown>;
    createdAt: Date;
  }

  const events: SeedEvent[] = [];
  const randomDate = () => {
    const d = new Date();
    d.setHours(d.getHours() - Math.floor(Math.random() * 30 * 24));
    return d;
  };

  for (let i = 0; i < targets.visited; i++) {
    events.push({ name: 'page_view', props: { page: 'landing' }, createdAt: randomDate() });
  }
  for (let i = 0; i < targets.analyzeStart; i++) {
    events.push({ name: 'analyze_start', props: {}, createdAt: randomDate() });
  }
  for (let i = 0; i < targets.analyzeDone; i++) {
    events.push({ name: 'analyze_done', props: {}, createdAt: randomDate() });
  }
  for (let i = 0; i < Math.floor(targets.exported / 2); i++) {
    events.push({ name: 'export_html', props: {}, createdAt: randomDate() });
  }
  for (let i = 0; i < targets.exported - Math.floor(targets.exported / 2); i++) {
    events.push({ name: 'export_markdown', props: {}, createdAt: randomDate() });
  }

  // Insert in batches using raw SQL to set createdAt explicitly
  let inserted = 0;
  for (let i = 0; i < events.length; i += 200) {
    const batch = events.slice(i, i + 200);
    const valuesSql = batch
      .map(e => {
        const ts = e.createdAt.toISOString();
        const props = JSON.stringify(e.props).replace(/'/g, "''");
        const name = e.name.replace(/'/g, "''");
        return `(gen_random_uuid()::text, '${name}', '${props}'::jsonb, '${ts}'::timestamptz)`;
      })
      .join(',\n');

    await prisma.$executeRawUnsafe(`
      INSERT INTO "Event" (id, name, props, "createdAt")
      VALUES ${valuesSql}
    `);
    inserted += batch.length;
  }

  return NextResponse.json({ ok: true, inserted, targets });
}
