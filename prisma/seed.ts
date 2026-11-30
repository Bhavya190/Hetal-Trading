import { PrismaClient, Role, Department } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Clearing database...');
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

  console.log('Seeding users...');
  const adminPassword = bcrypt.hashSync('adminpassword', 10);
  const accountantPassword = bcrypt.hashSync('accountantpassword', 10);
  const marketingPassword = bcrypt.hashSync('marketingpassword', 10);

  // 2 Admins
  const admin1 = await prisma.user.create({
    data: {
      email: 'admin1@example.com',
      name: 'Rajesh Patel',
      password: adminPassword,
      role: Role.ADMIN,
      isActive: true,
    },
  });

  await prisma.user.create({
    data: {
      email: 'admin2@example.com',
      name: 'Amit Raksha',
      password: adminPassword,
      role: Role.ADMIN,
      isActive: true,
    },
  });

  // 2 Accountants
  const accountant1 = await prisma.user.create({
    data: {
      email: 'accountant1@example.com',
      name: 'Nisha Sharma',
      password: accountantPassword,
      role: Role.ACCOUNTANT,
      isActive: true,
    },
  });

  const accountant2 = await prisma.user.create({
    data: {
      email: 'accountant2@example.com',
      name: 'Vikram Singh',
      password: accountantPassword,
      role: Role.ACCOUNTANT,
      isActive: true,
    },
  });

  // 2 Marketing agents
  await prisma.user.create({
    data: {
      email: 'marketing1@example.com',
      name: 'Priya Verma',
      password: marketingPassword,
      role: Role.MARKETING,
      isActive: true,
    },
  });

  await prisma.user.create({
    data: {
      email: 'marketing2@example.com',
      name: 'Rahul Mehta',
      password: marketingPassword,
      role: Role.MARKETING,
      isActive: true,
    },
  });

  console.log('Seeding clients...');
  const client1 = await prisma.client.create({
    data: {
      name: 'Acme Corporation',
      mobileNumber: '9876543210',
      address: '123 Business Rd',
      state: 'New York',
      pincode: '10001',
      maxDueDays: 30,
    },
  });

  const client2 = await prisma.client.create({
    data: {
      name: 'Globex Corp',
      mobileNumber: '8765432109',
      address: '456 Tech Blvd',
      state: 'California',
      pincode: '94016',
      maxDueDays: 45,
    },
  });

  const client3 = await prisma.client.create({
    data: {
      name: 'Initech LLC',
      mobileNumber: '7654321098',
      address: '789 Office Park',
      state: 'Texas',
      pincode: '73301',
      maxDueDays: 15,
    },
  });

  console.log('Seeding products...');
  const product1 = await prisma.product.create({
    data: {
      name: 'RE Copper Wire 10mm',
      serialNumber: 'RE-COP-10',
      purchasePrice: 45.50,
      sellingPrice: 55.00,
      gstRate: 18,
      unit: 'mtr',
      productFrom: Department.RE,
      inventory: 500,
    },
  });

  const product2 = await prisma.product.create({
    data: {
      name: 'RE PVC Conduit pipe',
      serialNumber: 'RE-PVC-PIPE',
      purchasePrice: 12.00,
      sellingPrice: 15.00,
      gstRate: 18,
      unit: 'mtr',
      productFrom: Department.RE,
      inventory: 1000,
    },
  });

  const product3 = await prisma.product.create({
    data: {
      name: 'PHD Seamless Steel Pipe',
      serialNumber: 'PHD-STL-01',
      purchasePrice: 150.00,
      sellingPrice: 180.00,
      gstRate: 18,
      unit: 'mtr',
      productFrom: Department.PHD,
      inventory: 250,
    },
  });

  const product4 = await prisma.product.create({
    data: {
      name: 'PHD Reinforced Hose',
      serialNumber: 'PHD-RFN-HOSE',
      purchasePrice: 32.50,
      sellingPrice: 40.00,
      gstRate: 18,
      unit: 'mtr',
      productFrom: Department.PHD,
      inventory: 350,
    },
  });

  console.log('Seeding sales ledger...');
  // Bill B-1001 for Client 1 by Accountant 1
  await prisma.sales.create({
    data: {
      billNumber: 'B-1001',
      date: new Date(new Date().setDate(new Date().getDate() - 2)),
      productId: product1.id,
      quantity: 50,
      clientId: client1.id,
      amount: 2275.00, // 50 * 45.5
      extraCharges: 45.00,
      createdBy: accountant1.id,
    },
  });

  await prisma.sales.create({
    data: {
      billNumber: 'B-1001',
      date: new Date(new Date().setDate(new Date().getDate() - 2)),
      productId: product2.id,
      quantity: 100,
      clientId: client1.id,
      amount: 1200.00, // 100 * 12.0
      extraCharges: 0.0,
      createdBy: accountant1.id,
    },
  });

  // Bill B-1002 for Client 2 by Accountant 2
  await prisma.sales.create({
    data: {
      billNumber: 'B-1002',
      date: new Date(),
      productId: product3.id,
      quantity: 12,
      clientId: client2.id,
      amount: 1800.00, // 12 * 150.0
      extraCharges: 150.00,
      createdBy: accountant2.id,
    },
  });

  console.log('Seeding vendors...');
  const vendor1 = await prisma.vendor.create({
    data: {
      name: 'Krishna Textiles',
      mobileNumber: '9988776655',
      address: '104 Textile Market, Surat, Gujarat - 395002',
    },
  });

  const vendor2 = await prisma.vendor.create({
    data: {
      name: 'Vardhman Fabrics',
      mobileNumber: '8877665544',
      address: 'Industrial Area Phase-1, Ludhiana, Punjab - 141003',
    },
  });

  const vendor3 = await prisma.vendor.create({
    data: {
      name: 'Apex Yarn Suppliers',
      mobileNumber: '7766554433',
      address: '55 Spinning Mill Compound, Coimbatore, Tamil Nadu - 641001',
    },
  });

  console.log('Seeding purchases...');
  await prisma.purchase.create({
    data: {
      date: new Date(new Date().setDate(new Date().getDate() - 10)),
      productId: product1.id,
      vendorId: vendor1.id,
      quantity: 200,
      totalAmount: 9100.00, // 200 * 45.50
    },
  });

  await prisma.purchase.create({
    data: {
      date: new Date(new Date().setDate(new Date().getDate() - 5)),
      productId: product3.id,
      vendorId: vendor2.id,
      quantity: 50,
      totalAmount: 7500.00, // 50 * 150.00
    },
  });

  console.log('Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
