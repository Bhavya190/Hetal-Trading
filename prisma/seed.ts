import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Clearing entire database...');
  // Clean tables in reverse dependency order
  await prisma.salesReturnItem.deleteMany({});
  await prisma.salesReturn.deleteMany({});
  await prisma.purchaseReturnItem.deleteMany({});
  await prisma.purchaseReturn.deleteMany({});
  await prisma.quotationItem.deleteMany({});
  await prisma.quotation.deleteMany({});
  await prisma.vendorPayment.deleteMany({});
  await prisma.ledger.deleteMany({});
  await prisma.auditLog.deleteMany({});
  await prisma.sales.deleteMany({});
  await prisma.purchase.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.client.deleteMany({});
  await prisma.product.deleteMany({});
  await prisma.vendor.deleteMany({});
  await prisma.bankDetails.deleteMany({});

  console.log('Seeding user accounts...');
  const hashedPassword = bcrypt.hashSync('password123', 10);

  await prisma.user.create({
    data: {
      email: 'admin@hetaltrading.com',
      name: 'Hetal Trading Admin',
      password: hashedPassword,
      role: Role.ADMIN,
      isActive: true,
    },
  });

  await prisma.user.create({
    data: {
      email: 'accountant@hetaltrading.com',
      name: 'Hetal Trading Accountant',
      password: hashedPassword,
      role: Role.ACCOUNTANT,
      isActive: true,
    },
  });

  await prisma.user.create({
    data: {
      email: 'marketing@hetaltrading.com',
      name: 'Hetal Trading Marketing',
      password: hashedPassword,
      role: Role.MARKETING,
      isActive: true,
    },
  });

  console.log('Database seeded successfully with user accounts only!');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
