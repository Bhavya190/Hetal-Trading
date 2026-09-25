const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const ledgers = await prisma.ledger.findMany({
    take: 20,
    include: { client: true }
  });
  console.log('Ledgers count:', await prisma.ledger.count());
  console.log('Sample ledgers:', JSON.stringify(ledgers, null, 2));

  const client24Sales = await prisma.sales.findMany({
    where: { clientId: 24 },
    select: { id: true, billNumber: true, amount: true, extraCharges: true, isPaid: true, receivedAmount: true }
  });
  console.log('Client 24 Sales count:', client24Sales.length);
  console.log('Client 24 Sales paid count:', client24Sales.filter(s => s.isPaid).length);
  console.log('Client 24 Sales unpaid count:', client24Sales.filter(s => !s.isPaid).length);
  console.log('Client 24 Sales sample:', client24Sales.slice(0, 5));

  const client24Ledgers = await prisma.ledger.findMany({
    where: { clientId: 24 }
  });
  console.log('Client 24 Ledgers:', client24Ledgers);
}

main().catch(console.error).finally(() => prisma.$disconnect());
