import { PrismaClient } from '@prisma/client';

// Singleton pattern to prevent multiple Prisma instances
// This is crucial for connection pool management
const globalForPrisma = global as unknown as { prisma: PrismaClient };

const prisma = globalForPrisma.prisma || new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
    datasources: {
        db: {
            url: process.env.DATABASE_URL,
        },
    },
});

if (process.env.NODE_ENV !== 'production') {
    globalForPrisma.prisma = prisma;
}

// Graceful shutdown - close connections when process exits
process.on('beforeExit', async () => {
    await prisma.$disconnect();
});

export default prisma;
