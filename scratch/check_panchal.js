const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const panchalSales = await prisma.sales.findMany({
    where: { clientId: 24 },
    include: { product: true }
  });

  const depts = panchalSales.map(s => s.product ? s.product.productFrom : 'NO_PRODUCT');
  console.log('Panchal sales productFrom values:', [...new Set(depts)]);
  console.log('Panchal sales sample product:', panchalSales[0].product);
}

main().catch(console.error).finally(() => prisma.$disconnect());
