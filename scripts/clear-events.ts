import { PrismaClient } from '../lib/generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  const r = await prisma.event.deleteMany({});
  console.log(`Deleted ${r.count} events`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
