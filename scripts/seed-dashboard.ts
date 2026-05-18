/**
 * Seed analytics events for dashboard demo.
 * Run: DATABASE_URL="..." npx tsx scripts/seed-dashboard.ts
 */

import { PrismaClient } from '../lib/generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

// Funnel targets — realistic drop-off rates
const VISITED = 420;
const REGISTERED = Math.round(VISITED * 0.32);     // ~134
const ANALYZE_START = Math.round(REGISTERED * 0.68); // ~91
const ANALYZE_DONE = Math.round(ANALYZE_START * 0.78); // ~71
const EXPORTED = Math.round(ANALYZE_DONE * 0.44);     // ~31

const DAYS = 30;

function randomDate(daysAgo: number): Date {
  const now = new Date();
  const skewed = Math.pow(Math.random(), 0.6); // bias toward recent
  const offset = skewed * daysAgo;
  const d = new Date(now.getTime() - offset * 86400000);
  d.setHours(Math.floor(Math.random() * 18) + 6, Math.floor(Math.random() * 60));
  return d;
}

function fakeUserId(i: number): string {
  return `seed_user_${String(i).padStart(4, '0')}`;
}

function fakeSessionId(): string {
  return `sess_${Math.random().toString(36).slice(2, 10)}`;
}

const DOC_TYPES = ['insight', 'business', 'tech', 'finance', 'overview'];

async function main() {
  console.log('Seeding analytics events...');
  console.log(`Targets: visited=${VISITED}, registered=${REGISTERED}, analyze_start=${ANALYZE_START}, analyze_done=${ANALYZE_DONE}, exported=${EXPORTED}`);

  const events: { name: string; props: object; userId: string | null; sessionId: string | null; createdAt: Date }[] = [];

  // 1. Page views
  for (let i = 0; i < VISITED; i++) {
    events.push({
      name: 'page_view',
      props: { page: 'landing' },
      userId: null,
      sessionId: fakeSessionId(),
      createdAt: randomDate(DAYS),
    });
  }

  // 2. Signups
  for (let i = 0; i < REGISTERED; i++) {
    events.push({
      name: 'auth_signup',
      props: {},
      userId: fakeUserId(i),
      sessionId: fakeSessionId(),
      createdAt: randomDate(DAYS),
    });
  }

  // 3. Analyze starts
  for (let i = 0; i < ANALYZE_START; i++) {
    events.push({
      name: 'analyze_start',
      props: { ideaId: `idea_${i}`, docType: DOC_TYPES[Math.floor(Math.random() * DOC_TYPES.length)] },
      userId: fakeUserId(i),
      sessionId: fakeSessionId(),
      createdAt: randomDate(DAYS),
    });
  }

  // 4. Analyze done
  for (let i = 0; i < ANALYZE_DONE; i++) {
    events.push({
      name: 'analyze_done',
      props: {
        ideaId: `idea_${i}`,
        docType: DOC_TYPES[Math.floor(Math.random() * DOC_TYPES.length)],
        tokensIn: 800 + Math.floor(Math.random() * 400),
        tokensOut: 1500 + Math.floor(Math.random() * 1000),
      },
      userId: fakeUserId(i),
      sessionId: fakeSessionId(),
      createdAt: randomDate(DAYS),
    });
  }

  // 5. Exports
  for (let i = 0; i < EXPORTED; i++) {
    events.push({
      name: Math.random() > 0.5 ? 'export_html' : 'export_markdown',
      props: { ideaId: `idea_${i}` },
      userId: fakeUserId(i),
      sessionId: fakeSessionId(),
      createdAt: randomDate(DAYS),
    });
  }

  // Extra events for richness
  for (let i = 0; i < 20; i++) {
    events.push({ name: 'refine_request', props: {}, userId: fakeUserId(i), sessionId: fakeSessionId(), createdAt: randomDate(DAYS) });
  }
  for (let i = 0; i < 15; i++) {
    events.push({ name: 'beta_image', props: {}, userId: fakeUserId(i), sessionId: fakeSessionId(), createdAt: randomDate(DAYS) });
  }
  for (let i = 0; i < 10; i++) {
    events.push({ name: 'beta_ppt', props: {}, userId: fakeUserId(i), sessionId: fakeSessionId(), createdAt: randomDate(DAYS) });
  }

  // Batch insert
  const BATCH = 500;
  for (let i = 0; i < events.length; i += BATCH) {
    const batch = events.slice(i, i + BATCH);
    await prisma.event.createMany({ data: batch, skipDuplicates: true });
    console.log(`Inserted ${Math.min(i + BATCH, events.length)}/${events.length}`);
  }

  console.log(`\nDone! Total events: ${events.length}`);
  console.log(`Funnel: ${VISITED} visited → ${REGISTERED} registered → ${ANALYZE_START} started → ${ANALYZE_DONE} done → ${EXPORTED} exported`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
