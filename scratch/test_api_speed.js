const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testQuerySpeed() {
  console.time('Fetch Sales Query');
  const sales = await prisma.sales.findMany({
    include: {
      client: true,
      product: true,
      user: {
        select: { id: true, name: true, email: true, role: true }
      }
    },
    orderBy: { date: 'desc' }
  });
  console.timeEnd('Fetch Sales Query');
  console.log(`Fetched ${sales.length} sales records`);

  console.time('Fetch Clients Query');
  const clients = await prisma.client.findMany({
    orderBy: { name: 'asc' }
  });
  console.timeEnd('Fetch Clients Query');
  console.log(`Fetched ${clients.length} client records`);

  await prisma.$disconnect();
}

testQuerySpeed();
