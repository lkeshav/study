import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// Only create Prisma client if DATABASE_URL is set
const hasDatabase = !!process.env.DATABASE_URL && process.env.DATABASE_URL !== "";

export const prisma = hasDatabase
  ? (globalForPrisma.prisma ??
    new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : [],
    }))
  : (null as any);

if (process.env.NODE_ENV !== 'production' && hasDatabase) {
  globalForPrisma.prisma = prisma;
}

