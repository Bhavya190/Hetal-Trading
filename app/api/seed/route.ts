import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import * as bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';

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
    await prisma.sale.deleteMany({});
    await prisma.user.deleteMany({});
    await prisma.customer.deleteMany({});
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

    const admin2 = await prisma.user.create({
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
    const marketing1 = await prisma.user.create({
      data: {
        email: 'marketing1@example.com',
        name: 'Priya Verma',
        password: marketingPassword,
        role: Role.MARKETING,
        isActive: true,
      },
    });

    const marketing2 = await prisma.user.create({
      data: {
        email: 'marketing2@example.com',
        name: 'Rahul Mehta',
        password: marketingPassword,
        role: Role.MARKETING,
        isActive: true,
      },
    });

    console.log('API Seeding customers...');
    const customer1 = await prisma.customer.create({
      data: {
        name: 'Acme Corporation',
        phone: '9876543210',
        email: 'contact@acme.com',
        address: '123 Business Rd, New York, NY',
      },
    });

    const customer2 = await prisma.customer.create({
      data: {
        name: 'Globex Corp',
        phone: '8765432109',
        email: 'info@globex.com',
        address: '456 Tech Blvd, San Francisco, CA',
      },
    });

    const customer3 = await prisma.customer.create({
      data: {
        name: 'Initech LLC',
        phone: '7654321098',
        email: 'billing@initech.com',
        address: '789 Office Park, Austin, TX',
      },
    });

    console.log('API Seeding products...');
    const product1 = await prisma.product.create({
      data: {
        name: 'Enterprise Software Subscription',
        sku: 'ENT-SUB-01',
        price: 1200.00,
        stock: 999,
      },
    });

    const product2 = await prisma.product.create({
      data: {
        name: 'Cloud Hosting Pack Pro',
        sku: 'CLD-HST-PRO',
        price: 350.00,
        stock: 500,
      },
    });

    const product3 = await prisma.product.create({
      data: {
        name: 'Premium Consulting Hours (10h)',
        sku: 'CNS-PREM-10',
        price: 2500.00,
        stock: 100,
      },
    });

    console.log('API Seeding sales...');
    await prisma.sale.create({
      data: {
        customerId: customer1.id,
        productId: product1.id,
        quantity: 2,
        total: 2400.00,
        createdBy: accountant1.id,
        createdAt: new Date(new Date().setDate(new Date().getDate() - 10)),
      },
    });

    await prisma.sale.create({
      data: {
        customerId: customer2.id,
        productId: product2.id,
        quantity: 5,
        total: 1750.00,
        createdBy: accountant1.id,
        createdAt: new Date(new Date().setDate(new Date().getDate() - 5)),
      },
    });

    await prisma.sale.create({
      data: {
        customerId: customer3.id,
        productId: product3.id,
        quantity: 1,
        total: 2500.00,
        createdBy: accountant2.id,
        createdAt: new Date(),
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
