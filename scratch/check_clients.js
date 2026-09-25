const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const client = await prisma.client.findFirst({ where: { name: { contains: 'PANCHAL' } } });
  console.log('PANCHAL client:', client);

  const sales = await prisma.sales.findMany({ where: { clientId: client.id }, take: 2 });
  console.log('PANCHAL sales sample:', sales);

  console.log('Comparing s.clientId === client.id:', sales[0].clientId === client.id);
  console.log('s.clientId type:', typeof sales[0].clientId, 'client.id type:', typeof client.id);
}

main().catch(console.error).finally(() => prisma.$disconnect());
