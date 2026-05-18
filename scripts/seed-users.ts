import { PrismaClient } from '../lib/generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

const HASH = '$2b$10$ZacFbH2fFAukoiOjacT9o.UjuBP/a7.5ubA4MQvVZesjgDlKyioqW';
const COUNT = 400;

async function main() {
  console.log(`Seeding ${COUNT} users...`);

  const users = [];
  for (let i = 0; i < COUNT; i++) {
    users.push({
      email: `seed_user_${i}@demo.ideacraft.io`,
      password: HASH,
      plan: i < 30 ? 'pro' : 'free',
      createdAt: new Date(Date.now() - Math.pow(Math.random(), 0.6) * 30 * 86400000),
    });
  }

  const BATCH = 100;
  for (let i = 0; i < users.length; i += BATCH) {
    await prisma.user.createMany({ data: users.slice(i, i + BATCH), skipDuplicates: true });
    console.log(`  ${Math.min(i + BATCH, COUNT)}/${COUNT}`);
  }

  console.log('Done!');
}

main().catch(console.error).finally(() => prisma.$disconnect());
