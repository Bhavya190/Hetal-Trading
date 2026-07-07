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

    const { clientId, amount, date, summary } = await req.json();
    const paymentAmount = Number(amount);

    if (!clientId || isNaN(paymentAmount) || paymentAmount <= 0) {
      return NextResponse.json(
        { error: 'Valid Client ID and payment amount greater than 0 are required' },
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

      for (const sale of unpaidSales) {
        const saleTotal = sale.amount + sale.extraCharges;

        if (remainingPayment >= saleTotal) {
          // Fully pay this sale
          const updated = await tx.sales.update({
            where: { id: sale.id },
            data: { isPaid: true },
          });
          updatedSales.push(updated);
          remainingPayment -= saleTotal;
        } else {
          // Partially pay this sale
          // Subtract from amount or extraCharges
          let newAmount = sale.amount;
          let newExtraCharges = sale.extraCharges;

          if (remainingPayment <= sale.amount) {
            newAmount = sale.amount - remainingPayment;
          } else {
            const excess = remainingPayment - sale.amount;
            newAmount = 0;
            newExtraCharges = Math.max(0, sale.extraCharges - excess);
          }

          const updated = await tx.sales.update({
            where: { id: sale.id },
            data: {
              amount: newAmount,
              extraCharges: newExtraCharges,
            },
          });
          updatedSales.push(updated);
          remainingPayment = 0;
        }

        if (remainingPayment <= 0) {
          break;
        }
      }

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
