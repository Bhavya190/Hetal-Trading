import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getUserFromReq } from '@/lib/auth';
import { Role, Department } from '@prisma/client';
import { syncClientPayments } from '@/lib/paymentSync';

export async function POST(req: NextRequest) {
  try {
    const currentUser = await getUserFromReq(req);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (currentUser.role !== Role.ADMIN && currentUser.role !== Role.ACCOUNTANT && currentUser.role !== Role.MARKETING) {
      return NextResponse.json(
        { error: 'Forbidden: Only authorized roles can record bulk monthly entries' },
        { status: 403 }
      );
    }

    const { clientId, month, totalAmount, receivedAmount, department } = await req.json();

    const parsedClientId = Number(clientId);
    const parsedTotalAmount = Math.round(Number(totalAmount));
    const parsedReceivedAmount = receivedAmount ? Math.round(Number(receivedAmount)) : 0;

    if (!parsedClientId || isNaN(parsedClientId)) {
      return NextResponse.json({ error: 'Valid Client ID is required' }, { status: 400 });
    }

    if (!month) {
      return NextResponse.json({ error: 'Month of sale is required' }, { status: 400 });
    }

    if (isNaN(parsedTotalAmount) || parsedTotalAmount <= 0) {
      return NextResponse.json({ error: 'Total amount of month sale must be greater than 0' }, { status: 400 });
    }

    if (!department || (department !== 'RE' && department !== 'PHD')) {
      return NextResponse.json({ error: 'Company/Department must be RE or PHD' }, { status: 400 });
    }

    // Check client exists
    const client = await prisma.client.findUnique({
      where: { id: parsedClientId },
    });
    if (!client) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 });
    }

    // Find or create dedicated bulk product spec for this department
    const serialCode = `BULK-${department}`;
    let product = await prisma.product.findFirst({
      where: { serialNumber: serialCode },
    });

    if (!product) {
      product = await prisma.product.create({
        data: {
          serialNumber: serialCode,
          name: `Bulk Monthly Entry`,
          purchasePrice: 0,
          sellingPrice: 0,
          productFrom: department as Department,
          unit: 'lot',
          inventory: 99999,
        },
      });
    }

    const dateObj = new Date(`${month}-01T00:00:00.000Z`);
    const billNumber = `BULK-${month.replace('-', '')}-${department}`;
    const isPaid = parsedReceivedAmount >= parsedTotalAmount;

    const result = await prisma.$transaction(async (tx) => {
      // 1. Create Sales Record
      const sale = await tx.sales.create({
        data: {
          date: dateObj,
          billNumber,
          productId: product.id,
          clientId: parsedClientId,
          quantity: 1,
          amount: parsedTotalAmount,
          extraCharges: 0,
          createdBy: currentUser.id,
          isPaid,
          receivedAmount: Math.min(parsedReceivedAmount, parsedTotalAmount),
        },
        include: {
          client: true,
          product: true,
        },
      });

      // 2. If received amount > 0, create CREDIT Ledger entry
      let ledgerEntry = null;
      if (parsedReceivedAmount > 0) {
        const roleStr = currentUser.role === Role.ADMIN ? 'admin' : currentUser.role.toLowerCase();
        ledgerEntry = await (tx as any).ledger.create({
          data: {
            type: 'CREDIT',
            clientId: parsedClientId,
            department: department as Department,
            amount: parsedReceivedAmount,
            date: dateObj,
            summary: `mark as paid by ${roleStr} | Bill #${billNumber} (Bulk Monthly Payment for ${month})`,
            createdBy: currentUser.id,
          },
        });
      }

      // 3. Audit Log
      await tx.auditLog.create({
        data: {
          userId: currentUser.id,
          action: 'BULK_MONTHLY_ENTRY_CREATED',
          meta: {
            clientId: parsedClientId,
            clientName: client.name,
            month,
            totalAmount: parsedTotalAmount,
            receivedAmount: parsedReceivedAmount,
            department,
            billNumber,
          },
        },
      });

      return { sale, ledgerEntry };
    }, { maxWait: 10000, timeout: 30000 });

    // Auto-sync payment allocations across all bills for this client
    await syncClientPayments(parsedClientId);

    return NextResponse.json({
      message: 'Bulk monthly entry recorded successfully',
      data: result,
    });
  } catch (error: any) {
    console.error('Bulk entry error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to record bulk entry' },
      { status: 500 }
    );
  }
}
