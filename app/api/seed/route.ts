import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import * as bcrypt from 'bcryptjs';
import { Role, Department } from '@prisma/client';

export async function GET(req: NextRequest) {
  // Only allow running in development
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json(
      { error: 'Forbidden: Seeding is only allowed in development mode.' },
      { status: 403 }
    );
  }

  try {
    console.log('API Clear DB starting...');
    // Clean tables in reverse dependency order
    await prisma.auditLog.deleteMany({});
    await prisma.sales.deleteMany({});
    await prisma.user.deleteMany({});
    await prisma.client.deleteMany({});
    await prisma.product.deleteMany({});

    console.log('API Seeding users...');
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

    console.log('API Seeding clients...');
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

    console.log('API Seeding products...');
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

    console.log('API Seeding sales ledger...');
    await prisma.sales.create({
      data: {
        billNumber: 'B-1001',
        date: new Date(new Date().setDate(new Date().getDate() - 2)),
        productId: product1.id,
        quantity: 50,
        clientId: client1.id,
        amount: 2275.00,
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
        amount: 1200.00,
        extraCharges: 0.0,
        createdBy: accountant1.id,
      },
    });

    await prisma.sales.create({
      data: {
        billNumber: 'B-1002',
        date: new Date(),
        productId: product3.id,
        quantity: 12,
        clientId: client2.id,
        amount: 1800.00,
        extraCharges: 150.00,
        createdBy: accountant2.id,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Database programmatically seeded successfully!',
    });
  } catch (error: any) {
    console.error('API seeding failed:', error);
    return NextResponse.json(
      { error: 'Seeding failed', details: error.message },
      { status: 500 }
    );
  }
}
