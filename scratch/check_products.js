const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const sales = await prisma.sales.findMany({
    take: 10,
    select: {
      id: true,
      clientId: true,
      amount: true,
      extraCharges: true,
      isPaid: true,
      receivedAmount: true,
      product: { select: { name: true, productFrom: true } }
    }
  });
  console.log('Sample sales from DB:', JSON.stringify(sales, null, 2));

  const totalUnpaidSales = await prisma.sales.count({ where: { isPaid: false } });
  const totalPaidSales = await prisma.sales.count({ where: { isPaid: true } });
  console.log('Total unpaid sales count:', totalUnpaidSales);
  console.log('Total paid sales count:', totalPaidSales);
}

main().catch(console.error).finally(() => prisma.$disconnect());
