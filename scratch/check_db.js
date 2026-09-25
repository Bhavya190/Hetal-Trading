const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const clientsCount = await prisma.client.count();
  const salesCount = await prisma.sales.count();
  const ledgersCount = await prisma.ledger.count();

  console.log('=== DB STATS ===');
  console.log('Clients count:', clientsCount);
  console.log('Sales count:', salesCount);
  console.log('Ledgers count:', ledgersCount);

  const salesGrouped = await prisma.sales.groupBy({
    by: ['clientId'],
    _count: { id: true },
    _sum: { amount: true, extraCharges: true, receivedAmount: true },
  });
  console.log('Sales grouped by clientId:', JSON.stringify(salesGrouped, null, 2));

  const firstSales = await prisma.sales.findMany({
    take: 5,
    include: { product: true, client: true }
  });
  console.log('First 5 Sales:', JSON.stringify(firstSales, null, 2));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
