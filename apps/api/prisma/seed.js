import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

console.log('Prisma seed is ready for the relational schema. Use the API campaign endpoint to create a campaign.');
await prisma.$disconnect();
