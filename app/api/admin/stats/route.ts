import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getUserFromReq } from '@/lib/auth';
import { Role } from '@prisma/client';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const currentUser = await getUserFromReq(req);
    if (!currentUser || currentUser.role !== Role.ADMIN) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [usersCount, productsCount, customersCount, salesCount] = await Promise.all([
      prisma.user.count(),
      prisma.product.count(),
      prisma.client.count(),
      prisma.sales.count(),
    ]);

    return NextResponse.json({
      users: usersCount,
      products: productsCount,
      customers: customersCount,
      sales: salesCount,
    });
  } catch (error: any) {
    console.error('Fetch admin stats error:', error);
    return NextResponse.json({ error: 'Failed to fetch admin statistics' }, { status: 500 });
  }
}
