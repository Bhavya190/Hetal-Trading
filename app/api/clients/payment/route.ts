import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getUserFromReq } from '@/lib/auth';
import { Role } from '@prisma/client';

export async function POST(req: NextRequest) {
  try {
    const currentUser = await getUserFromReq(req);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Restrict to ADMIN, ACCOUNTANT, MARKETING
    if (
      currentUser.role !== Role.ADMIN &&
      currentUser.role !== Role.ACCOUNTANT &&
      currentUser.role !== Role.MARKETING
    ) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { clientId, amount, date, summary, department } = await req.json();
    const paymentAmount = Number(amount);

    if (!clientId || isNaN(paymentAmount) || paymentAmount <= 0 || !department) {
      return NextResponse.json(
        { error: 'Valid Client ID, positive payment amount, and department are required' },
        { status: 400 }
      );
    }

    // Verify client exists
    const client = await prisma.client.findUnique({
      where: { id: Number(clientId) },
    });
    if (!client) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 });
    }

    // Fetch unpaid bills ordered by date asc (FIFO)
    const unpaidSales = await prisma.sales.findMany({
      where: {
        clientId: Number(clientId),
        isPaid: false,
        product: {
          productFrom: department,
        },
      },
      orderBy: {
        date: 'asc',
      },
    });

    if (unpaidSales.length === 0) {
      return NextResponse.json(
        { error: 'No unpaid/due sales found for this client to allocate payment to' },
        { status: 400 }
      );
    }

    // Run in a transaction
    const transactionResult = await prisma.$transaction(async (tx) => {
      let remainingPayment = paymentAmount;
      const updatedSales = [];
      const allocatedNotes: string[] = [];

      for (const sale of unpaidSales) {
        const saleTotal = sale.amount + sale.extraCharges;
        const alreadyPaid = (sale as any).receivedAmount || 0;
        const remainingDue = Math.max(0, saleTotal - alreadyPaid);

        if (remainingDue <= 0) {
          await tx.sales.update({
            where: { id: sale.id },
            data: { isPaid: true },
          });
          continue;
        }

        if (remainingPayment >= remainingDue) {
          // Fully pay this sale
          const updated = await tx.sales.update({
            where: { id: sale.id },
            data: {
              receivedAmount: saleTotal,
              isPaid: true
            } as any,
          });
          updatedSales.push(updated);
          remainingPayment -= remainingDue;
          if ((sale as any).billNumber) {
            allocatedNotes.push(`Cleared #${(sale as any).billNumber}`);
          }
        } else {
          // Partially pay this sale
          const updated = await tx.sales.update({
            where: { id: sale.id },
            data: {
              receivedAmount: alreadyPaid + remainingPayment,
              isPaid: false
            } as any,
          });
          updatedSales.push(updated);
          if ((sale as any).billNumber) {
            allocatedNotes.push(`Reduced #${(sale as any).billNumber} (by ₹${remainingPayment})`);
          }
          remainingPayment = 0;
        }

        if (remainingPayment <= 0) {
          break;
        }
      }

      const generatedSummary = allocatedNotes.length > 0
        ? `${summary ? summary + ' | ' : ''}${allocatedNotes.join(', ')}`
        : summary || 'Recorded Payment Received';

      // Create Ledger record of type CREDIT
      await (tx as any).ledger.create({
        data: {
          type: 'CREDIT',
          clientId: Number(clientId),
          amount: paymentAmount,
          department,
          date: date ? new Date(date) : new Date(),
          summary: generatedSummary,
          createdBy: currentUser.id,
        },
      });

      // Record Audit Log inside the transaction
      await tx.auditLog.create({
        data: {
          userId: currentUser.id,
          action: 'RECORD_CLIENT_PAYMENT',
          meta: {
            clientId: Number(clientId),
            clientName: client.name,
            paymentAmount,
            date: date ? new Date(date) : new Date(),
            summary: summary || '',
            allocatedSalesCount: updatedSales.length,
          },
        },
      });

      return { updatedSales, remainingPayment };
    });

    return NextResponse.json({
      message: 'Payment allocated successfully',
      allocatedAmount: paymentAmount,
      remainingUnallocated: transactionResult.remainingPayment,
      updatedInvoicesCount: transactionResult.updatedSales.length,
    });
  } catch (error: any) {
    console.error('Record payment error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to allocate client payment' },
      { status: 500 }
    );
  }
}
