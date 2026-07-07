import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getUserFromReq } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const currentUser = await getUserFromReq(req);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const clients = await prisma.client.findMany({
      orderBy: { name: 'asc' },
    });

    return NextResponse.json(clients);
  } catch (error: any) {
    console.error('Fetch clients error:', error);
    return NextResponse.json({ error: 'Failed to fetch clients' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const currentUser = await getUserFromReq(req);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, mobileNumber, address, state, pincode, maxDueDays } = await req.json();

    if (!name || !mobileNumber || !address || !state || !pincode) {
      return NextResponse.json(
        { error: 'Name, mobile number, address, state, and pincode are required' },
        { status: 400 }
      );
    }

    const client = await prisma.client.create({
      data: {
        name,
        mobileNumber,
        address,
        state,
        pincode,
        maxDueDays: maxDueDays ? Number(maxDueDays) : 30,
      },
    });

    // Create Audit Log
    await prisma.auditLog.create({
      data: {
        userId: currentUser.id,
        action: 'CREATE_CLIENT_SUCCESS',
        meta: { clientId: client.id, name, mobileNumber },
      },
    });

    return NextResponse.json(client, { status: 201 });
  } catch (error: any) {
    console.error('Create client error:', error);
    return NextResponse.json({ error: 'Failed to create client' }, { status: 500 });
  }
}
